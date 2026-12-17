from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from datetime import datetime, timezone, timedelta, date
from decimal import Decimal, InvalidOperation
from functools import wraps
from io import BytesIO
from flask import Blueprint, jsonify, request, session, send_file
from werkzeug.security import generate_password_hash, check_password_hash
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from app import db
from app.models import User, DashboardState, ReportRecord, CloudResource, ResourceMetric, CloudCost, Anomaly, Recommendation

api = Blueprint("api", __name__)
VALID_PROVIDERS = {"AWS", "AZURE", "GCP"}

def error(message, status=400):
    return jsonify({"error": message}), status

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("user_id"):
            return error("Please sign in to access this endpoint.", 401)
        return fn(*args, **kwargs)
    return wrapper

def current_user():
    return db.session.get(User, session.get("user_id"))

def parse_dt(value):
    if not value:
        return datetime.now(timezone.utc)
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None

@api.post("/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    if not name or not email or "@" not in email:
        return error("Enter a valid name and email.")
    if len(password) < 10:
        return error("Password must contain at least 10 characters.")
    if User.query.filter_by(email=email).first():
        return error("An account with this email already exists.", 409)
    user = User(name=name, email=email, password_hash=generate_password_hash(password))
    db.session.add(user)
    db.session.flush()
    db.session.add(DashboardState(user_id=user.id, state_json={}, last_section="dashboard"))
    db.session.commit()
    session.clear()
    session["user_id"] = user.id
    return jsonify({"message": "Account created.", "user": {"id": user.id, "name": user.name, "email": user.email}}), 201

@api.post("/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return error("Invalid email or password.", 401)
    session.clear()
    session["user_id"] = user.id
    return jsonify({"message": "Signed in.", "user": {"id": user.id, "name": user.name, "email": user.email}})

@api.post("/auth/logout")
@login_required
def logout():
    session.clear()
    return jsonify({"message": "Signed out."})

@api.get("/auth/me")
@login_required
def me():
    user = current_user()
    if not user:
        session.clear()
        return error("Session is no longer valid. Please sign in again.", 401)
    return jsonify({"id": user.id, "name": user.name, "email": user.email})

@api.get("/dashboard/state")
@login_required
def get_dashboard_state():
    user = current_user()
    state = user.dashboard_state
    if not state:
        state = DashboardState(user_id=user.id, state_json={}, last_section="dashboard")
        db.session.add(state)
        db.session.commit()
    return jsonify({"state": state.state_json, "last_section": state.last_section,
                    "updated_at": state.updated_at.isoformat() if state.updated_at else None})

@api.put("/dashboard/state")
@login_required
def save_dashboard_state():
    data = request.get_json(silent=True) or {}
    state_json = data.get("state", {})
    last_section = str(data.get("last_section", "dashboard")).strip()
    if not isinstance(state_json, dict):
        return error("state must be a JSON object.")
    if len(last_section) > 100:
        return error("last_section is too long.")
    user = current_user()
    state = user.dashboard_state
    if not state:
        state = DashboardState(user_id=user.id, state_json={})
        db.session.add(state)
    state.state_json = state_json
    state.last_section = last_section or "dashboard"
    state.updated_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({"message": "Dashboard progress saved.", "last_section": state.last_section,
                    "updated_at": state.updated_at.isoformat()})

@api.get("/resources")
@login_required
def resources():
    items = CloudResource.query.order_by(CloudResource.id.desc()).all()
    return jsonify({"items": [x.to_dict() for x in items], "count": len(items),
                    "data_note": "Demo starter resources are shared sample data; add per-user ownership before multi-user production use."})

@api.post("/resources")
@login_required
def create_resource():
    data = request.get_json(silent=True) or {}
    resource_id = str(data.get("resource_id", "")).strip()
    provider = str(data.get("provider", "")).strip().upper()
    resource_type = str(data.get("resource_type", "")).strip()
    if not resource_id or not resource_type:
        return error("resource_id and resource_type are required.")
    if provider not in VALID_PROVIDERS:
        return error("provider must be AWS, AZURE, or GCP.")
    if CloudResource.query.filter_by(resource_id=resource_id).first():
        return error("resource_id already exists.", 409)
    item = CloudResource(resource_id=resource_id, provider=provider, resource_type=resource_type,
                         region=str(data.get("region", "")).strip() or None)
    db.session.add(item)
    db.session.commit()
    return jsonify(item.to_dict()), 201

@api.get("/metrics")
@login_required
def metrics():
    query = ResourceMetric.query
    rid = request.args.get("resource_id")
    if rid:
        query = query.join(CloudResource).filter(CloudResource.resource_id == rid)
    limit = min(max(request.args.get("limit", default=100, type=int), 1), 500)
    items = query.order_by(ResourceMetric.recorded_at.desc()).limit(limit).all()
    return jsonify({"items": [x.to_dict() for x in items], "count": len(items)})

@api.post("/metrics")
@login_required
def create_metric():
    data = request.get_json(silent=True) or {}
    resource = CloudResource.query.filter_by(resource_id=data.get("resource_id")).first()
    if not resource:
        return error("A valid resource_id is required.")
    try:
        cpu, mem = float(data["cpu_utilization"]), float(data["memory_utilization"])
        storage, network = float(data.get("storage_gb", 0)), float(data.get("network_mb", 0))
    except (KeyError, TypeError, ValueError):
        return error("CPU and memory utilization must be numeric.")
    if not 0 <= cpu <= 100 or not 0 <= mem <= 100 or storage < 0 or network < 0:
        return error("CPU/memory must be 0–100; storage/network cannot be negative.")
    recorded_at = parse_dt(data.get("recorded_at"))
    if recorded_at is None:
        return error("recorded_at must be ISO-8601.")
    item = ResourceMetric(resource_pk=resource.id, cpu_utilization=cpu, memory_utilization=mem,
                          storage_gb=storage, network_mb=network, recorded_at=recorded_at)
    db.session.add(item); db.session.commit()
    return jsonify(item.to_dict()), 201

@api.get("/costs")
@login_required
def costs():
    items = CloudCost.query.order_by(CloudCost.recorded_at.desc()).limit(500).all()
    return jsonify({"items": [x.to_dict() for x in items], "count": len(items)})

@api.get("/forecast")
@login_required
def cost_forecast():
    """Return a transparent daily-average baseline forecast per currency."""
    costs = (
        CloudCost.query
        .order_by(CloudCost.recorded_at.asc())
        .limit(500)
        .all()
    )

    # Group recorded costs by currency and calendar date.
    daily_totals = {}
    for item in costs:
        day = item.recorded_at.date().isoformat()
        currency = item.currency.upper()
        daily_totals.setdefault(currency, {})
        daily_totals[currency][day] = (
            daily_totals[currency].get(day, 0.0) + float(item.amount)
        )

    forecasts = []
    for currency, dates in sorted(daily_totals.items()):
        ordered_dates = sorted(dates)
        daily_values = [dates[day] for day in ordered_dates]

        # Avoid presenting a forecast as reliable with too little history.
        if len(ordered_dates) < 3:
            forecasts.append({
                "currency": currency,
                "status": "insufficient_data",
                "observed_days": len(ordered_dates),
                "minimum_required_days": 3,
                "historical_daily_costs": [
                    {"date": day, "amount": round(dates[day], 2)}
                    for day in ordered_dates
                ],
                "forecast": [],
                "message": (
                    "At least 3 distinct dates of recorded costs are "
                    "required for this baseline forecast."
                ),
            })
            continue

        average_daily_cost = sum(daily_values) / len(daily_values)
        last_date = date.fromisoformat(ordered_dates[-1])

        forecast_items = [
            {
                "date": (last_date + timedelta(days=offset)).isoformat(),
                "amount": round(average_daily_cost, 2),
            }
            for offset in range(1, 8)
        ]

        forecasts.append({
            "currency": currency,
            "status": "baseline_forecast",
            "method": "mean_of_observed_daily_costs",
            "observed_days": len(ordered_dates),
            "average_daily_cost": round(average_daily_cost, 2),
            "forecast_horizon_days": 7,
            "forecast": forecast_items,
            "estimated_7_day_cost": round(average_daily_cost * 7, 2),
            "historical_daily_costs": [
                {"date": day, "amount": round(dates[day], 2)}
                for day in ordered_dates
            ],
            "message": (
                "Simple baseline only; not a trained ML prediction. "
                "Unrecorded dates are not assumed to have zero cost."
            ),
        })

    return jsonify({
        "message": "Cost forecast analysis completed.",
        "algorithm": "daily_average_baseline_v1",
        "currency_groups": forecasts,
        "note": (
            "Forecasts are calculated separately for each currency. "
            "Results depend on the available recorded cost data."
        ),
    }), 200


@api.get("/forecast/ml")
@login_required
def ml_cost_forecast():
    """Forecast daily costs using linear regression when history is sufficient."""
    costs = (
        CloudCost.query
        .order_by(CloudCost.recorded_at.asc())
        .limit(500)
        .all()
    )

    # Aggregate costs by calendar date and currency.
    daily_totals = {}
    for item in costs:
        currency = item.currency.upper()
        day = item.recorded_at.date().isoformat()
        daily_totals.setdefault(currency, {})
        daily_totals[currency][day] = (
            daily_totals[currency].get(day, 0.0)
            + float(item.amount)
        )

    results = []

    for currency, date_totals in sorted(daily_totals.items()):
        dates = sorted(date_totals)
        values = [date_totals[day] for day in dates]

        # Require enough dates for a basic chronological holdout.
        minimum_days = 14
        if len(dates) < minimum_days:
            results.append({
                "currency": currency,
                "status": "insufficient_data",
                "observed_days": len(dates),
                "minimum_required_days": minimum_days,
                "forecast": [],
                "message": (
                    "More distinct daily observations are required "
                    "before training and evaluating this model."
                ),
            })
            continue

        # Encode dates as elapsed days from the first observation.
        import numpy as np

        day_numbers = np.array([
            (date.fromisoformat(day) - date.fromisoformat(dates[0])).days
            for day in dates
        ]).reshape(-1, 1)

        y = np.array(values, dtype=float)

        # Chronological holdout: train on earlier dates, test on later dates.
        split = max(10, int(len(dates) * 0.8))
        if len(dates) - split < 2:
            split = len(dates) - 2

        model = LinearRegression()
        model.fit(day_numbers[:split], y[:split])

        test_predictions = model.predict(day_numbers[split:])
        mae = float(mean_absolute_error(y[split:], test_predictions))

        # Refit on all observations only after evaluating the holdout.
        model.fit(day_numbers, y)

        last_day = date.fromisoformat(dates[-1])
        future_dates = [
            last_day + timedelta(days=offset)
            for offset in range(1, 8)
        ]

        future_numbers = np.array([
            (future_day - date.fromisoformat(dates[0])).days
            for future_day in future_dates
        ]).reshape(-1, 1)

        future_predictions = model.predict(future_numbers)

        forecast_items = [
            {
                "date": future_day.isoformat(),
                "amount": round(max(0.0, float(prediction)), 2),
            }
            for future_day, prediction in zip(
                future_dates, future_predictions
            )
        ]

        results.append({
            "currency": currency,
            "status": "ml_forecast",
            "model": "LinearRegression",
            "observed_days": len(dates),
            "training_days": split,
            "test_days": len(dates) - split,
            "test_mean_absolute_error": round(mae, 2),
            "forecast_horizon_days": 7,
            "forecast": forecast_items,
            "estimated_7_day_cost": round(
                sum(item["amount"] for item in forecast_items), 2
            ),
            "message": (
                "Experimental linear trend forecast. Historical "
                "evaluation does not guarantee future accuracy."
            ),
        })

    return jsonify({
        "message": "ML forecast analysis completed.",
        "algorithm": "scikit_learn_linear_regression_v1",
        "currency_groups": results,
        "note": (
            "Each currency is modeled separately. Only recorded "
            "dates are used; missing dates are not assumed to be zero."
        ),
    }), 200

@api.post("/costs")
@login_required
def create_cost():
    data = request.get_json(silent=True) or {}
    resource = CloudResource.query.filter_by(resource_id=data.get("resource_id")).first()
    if not resource:
        return error("A valid resource_id is required.")
    try:
        amount = Decimal(str(data["amount"]))
        if not amount.is_finite() or amount < 0:
            return error("amount must be non-negative.")
    except (KeyError, InvalidOperation, TypeError, ValueError):
        return error("amount must be numeric and non-negative.")
    currency = str(data.get("currency", "USD")).upper()
    if len(currency) != 3:
        return error("currency must be a three-letter code.")
    item = CloudCost(resource_pk=resource.id, amount=amount, currency=currency,
                     source=str(data.get("source", "sample")), recorded_at=parse_dt(data.get("recorded_at")))
    db.session.add(item); db.session.commit()
    return jsonify(item.to_dict()), 201

@api.get("/summary")
@login_required
def summary():
    from sqlalchemy import func
    total = db.session.query(func.coalesce(func.sum(CloudCost.amount), 0)).scalar()
    return jsonify({"resources_count": CloudResource.query.count(), "recorded_cost_total": float(total),
                    "open_anomalies": Anomaly.query.filter_by(status="open").count(),
                    "pending_recommendations": Recommendation.query.filter_by(status="pending").count(),
                    "note": "Cost totals should only be combined when currencies match."})

@api.get("/anomalies")
@login_required
def anomalies():
    items = Anomaly.query.order_by(Anomaly.detected_at.desc()).limit(200).all()
    return jsonify({"items": [x.to_dict() for x in items], "count": len(items)})


@api.post("/anomalies/detect")
@login_required
def detect_anomalies():
    resources = CloudResource.query.all()
    detected = []
    created_count = 0
    updated_count = 0

    try:
        for resource in resources:
            metric = (
                ResourceMetric.query
                .filter_by(resource_pk=resource.id)
                .order_by(ResourceMetric.recorded_at.desc())
                .first()
            )

            if metric is None:
                continue

            checks = [
                ("high_cpu", metric.cpu_utilization, 80.0, "CPU utilization"),
                ("high_memory", metric.memory_utilization, 85.0, "Memory utilization"),
            ]

            for rule, value, threshold, label in checks:
                if value < threshold:
                    continue

                description = (
                    f"{rule}: {label} is {value:.1f}%, "
                    f"which meets or exceeds the {threshold:.0f}% threshold. "
                    f"Observed value: {value:.1f}%; threshold: {threshold:.0f}%."
                )
                severity = "high" if value >= 95 else "medium"

                existing = Anomaly.query.filter(
                    Anomaly.resource_pk == resource.id,
                    Anomaly.status == "open",
                    Anomaly.description.startswith(f"{rule}:"),
                ).first()

                if existing:
                    existing.description = description
                    existing.severity = severity
                    detected.append(existing)
                    updated_count += 1
                else:
                    anomaly = Anomaly(
                        resource_pk=resource.id,
                        severity=severity,
                        description=description,
                        status="open",
                    )
                    db.session.add(anomaly)
                    detected.append(anomaly)
                    created_count += 1

        db.session.commit()

    except Exception:
        db.session.rollback()
        raise

    return jsonify({
        "message": "Rule-based anomaly detection completed.",
        "algorithm": "threshold_rules_v1",
        "thresholds": {
            "cpu_percent": 80,
            "memory_percent": 85,
            "high_severity_percent": 95,
        },
        "created": created_count,
        "updated": updated_count,
        "count": len(detected),
        "items": [item.to_dict() for item in detected],
        "note": (
            "Uses each resource's latest recorded metric. "
            "Thresholds are illustrative and should be tuned to workload requirements."
        ),
    }), 200

@api.get("/recommendations")
@login_required
def recommendations():
    items = Recommendation.query.order_by(Recommendation.created_at.desc()).limit(200).all()
    return jsonify({"items": [x.to_dict() for x in items], "count": len(items)})


@api.post("/recommendations/generate")
@login_required
def generate_recommendations():
    resources = CloudResource.query.all()
    generated = []
    created_count = 0
    updated_count = 0

    try:
        for resource in resources:
            metric = (
                ResourceMetric.query
                .filter_by(resource_pk=resource.id)
                .order_by(ResourceMetric.recorded_at.desc())
                .first()
            )

            if metric is None:
                continue

            cpu = float(metric.cpu_utilization)
            memory = float(metric.memory_utilization)

            # Only suggest a sizing review when both values are low.
            if cpu < 20 and memory < 30:
                action = "Review resource sizing"
                reason = (
                    f"Latest recorded CPU utilization is {cpu:.1f}% "
                    f"and memory utilization is {memory:.1f}%. "
                    "Both are below the initial review thresholds "
                    "(CPU < 20%, memory < 30%). Consider reviewing "
                    "historical peak usage and workload requirements "
                    "before changing the resource size."
                )
                confidence = 0.60
                rule = "low_utilization_review"

            # High utilization calls for capacity review, not downsizing.
            elif cpu >= 80 or memory >= 85:
                action = "Review capacity and performance"
                reason = (
                    f"Latest recorded CPU utilization is {cpu:.1f}% "
                    f"and memory utilization is {memory:.1f}%. "
                    "At least one value meets its high-utilization "
                    "threshold (CPU >= 80% or memory >= 85%). "
                    "Review workload demand and capacity before making changes."
                )
                confidence = 0.80
                rule = "high_utilization_review"

            else:
                continue

            # Avoid duplicating an existing pending recommendation
            # for the same resource and action.
            existing = Recommendation.query.filter_by(
                resource_pk=resource.id,
                action=action,
                status="pending",
            ).first()

            if existing:
                existing.reason = reason
                existing.confidence = confidence
                existing.is_simulated = True
                generated.append(existing)
                updated_count += 1
            else:
                item = Recommendation(
                    resource_pk=resource.id,
                    action=action,
                    reason=reason,
                    estimated_savings=Decimal("0.00"),
                    currency="USD",
                    confidence=confidence,
                    status="pending",
                    is_simulated=True,
                )
                db.session.add(item)
                generated.append(item)
                created_count += 1

        db.session.commit()

        # Flush pending inserts before serializing the results.
        for item in generated:
            db.session.refresh(item)

    except Exception:
        db.session.rollback()
        raise

    return jsonify({
        "message": "Rule-based recommendation generation completed.",
        "algorithm": "utilization_rules_v1",
        "created": created_count,
        "updated": updated_count,
        "count": len(generated),
        "items": [
            {
                **item.to_dict(),
                "explanation": item.reason,
                "estimated_savings_note": (
                    "No savings amount is estimated because verified "
                    "pricing and resource-sizing data are not yet available."
                ),
            }
            for item in generated
        ],
        "note": (
            "Recommendations use each resource's latest recorded metric. "
            "They are simulated suggestions, not automatic cloud changes."
        ),
    }), 200

@api.post("/recommendations")
@login_required
def create_recommendation():
    data = request.get_json(silent=True) or {}
    resource = CloudResource.query.filter_by(resource_id=data.get("resource_id")).first()
    action, reason = str(data.get("action", "")).strip(), str(data.get("reason", "")).strip()
    if not resource or not action or not reason:
        return error("Valid resource_id, action and reason are required.")
    try:
        savings = Decimal(str(data.get("estimated_savings", 0)))
        if not savings.is_finite() or savings < 0:
            return error("estimated_savings must be non-negative.")
    except (InvalidOperation, TypeError, ValueError):
        return error("estimated_savings must be numeric.")
    item = Recommendation(resource_pk=resource.id, action=action, reason=reason,
                          estimated_savings=savings, currency=str(data.get("currency", "USD")).upper(),
                          is_simulated=bool(data.get("is_simulated", True)))
    db.session.add(item); db.session.commit()
    return jsonify(item.to_dict()), 201

@api.post("/reports")
@login_required
def create_report():
    user = current_user()
    summary_data = {
        "resources_count": CloudResource.query.count(),
        "cost_records_count": CloudCost.query.count(),
        "anomalies_count": Anomaly.query.count(),
        "recommendations_count": Recommendation.query.count()
    }
    title = str((request.get_json(silent=True) or {}).get("title", "CloudWise AI Dashboard Report")).strip()
    if not title:
        title = "CloudWise AI Dashboard Report"
    report = ReportRecord(user_id=user.id, title=title, report_type="dashboard", snapshot_json=summary_data)
    db.session.add(report)
    db.session.commit()
    return jsonify({"message": "Report snapshot created.", "report": {
        "id": report.id, "title": report.title, "report_type": report.report_type,
        "snapshot": report.snapshot_json, "created_at": report.created_at.isoformat()
    }}), 201

@api.get("/reports")
@login_required
def list_reports():
    user = current_user()
    items = ReportRecord.query.filter_by(user_id=user.id).order_by(ReportRecord.created_at.desc()).all()
    return jsonify({"items": [{"id": r.id, "title": r.title, "report_type": r.report_type,
                              "snapshot": r.snapshot_json, "created_at": r.created_at.isoformat()} for r in items]})

@api.get("/reports/<int:report_id>/pdf")
@login_required
def download_report_pdf(report_id):
    user = current_user()
    report = ReportRecord.query.filter_by(id=report_id, user_id=user.id).first()
    if not report:
        return error("Report not found.", 404)
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title=report.title)
    styles = getSampleStyleSheet()
    story = [Paragraph("CloudWise AI", styles["Title"]), Paragraph(report.title, styles["Heading2"]),
             Paragraph("Generated: " + report.created_at.strftime("%Y-%m-%d %H:%M UTC"), styles["Normal"]),
             Spacer(1, 16), Paragraph("Dashboard Snapshot", styles["Heading2"])]
    rows = [["Metric", "Value"]]
    for key, value in (report.snapshot_json or {}).items():
        rows.append([key.replace("_", " ").title(), str(value)])
    table = Table(rows, hAlign="LEFT")
    table.setStyle(TableStyle([("BACKGROUND", (0,0), (-1,0), colors.HexColor("#dce8f5")),
                               ("GRID", (0,0), (-1,-1), 0.5, colors.grey),
                               ("PADDING", (0,0), (-1,-1), 8)]))
    story.append(table)
    story.append(Spacer(1, 18))
    story.append(Paragraph("Note: this report reflects the saved application snapshot. Demo data is not live cloud billing data.", styles["Italic"]))
    doc.build(story)
    buffer.seek(0)
    return send_file(buffer, mimetype="application/pdf", as_attachment=True,
                     download_name=f"cloudwise-report-{report.id}.pdf")
