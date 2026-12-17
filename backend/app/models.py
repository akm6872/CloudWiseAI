from datetime import datetime, timezone
from app import db

def utcnow():
    return datetime.now(timezone.utc)

class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    dashboard_state = db.relationship("DashboardState", backref="user", uselist=False, cascade="all, delete-orphan")
    reports = db.relationship("ReportRecord", backref="user", cascade="all, delete-orphan")

class DashboardState(db.Model):
    __tablename__ = "dashboard_states"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    state_json = db.Column(db.JSON, nullable=False, default=dict)
    last_section = db.Column(db.String(100), nullable=False, default="dashboard")
    updated_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

class ReportRecord(db.Model):
    __tablename__ = "report_records"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = db.Column(db.String(200), nullable=False)
    report_type = db.Column(db.String(50), nullable=False, default="dashboard")
    snapshot_json = db.Column(db.JSON, nullable=False, default=dict)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

class CloudResource(db.Model):
    __tablename__ = "cloud_resources"
    id = db.Column(db.Integer, primary_key=True)
    resource_id = db.Column(db.String(80), unique=True, nullable=False, index=True)
    provider = db.Column(db.String(20), nullable=False)
    resource_type = db.Column(db.String(80), nullable=False)
    region = db.Column(db.String(100))
    status = db.Column(db.String(30), nullable=False, default="active")
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    metrics = db.relationship("ResourceMetric", backref="resource", cascade="all, delete-orphan")
    costs = db.relationship("CloudCost", backref="resource", cascade="all, delete-orphan")
    def to_dict(self):
        return {"id": self.id, "resource_id": self.resource_id, "provider": self.provider,
                "resource_type": self.resource_type, "region": self.region, "status": self.status,
                "created_at": self.created_at.isoformat() if self.created_at else None}

class ResourceMetric(db.Model):
    __tablename__ = "resource_metrics"
    id = db.Column(db.Integer, primary_key=True)
    resource_pk = db.Column(db.Integer, db.ForeignKey("cloud_resources.id", ondelete="CASCADE"), nullable=False, index=True)
    recorded_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    cpu_utilization = db.Column(db.Float, nullable=False)
    memory_utilization = db.Column(db.Float, nullable=False)
    storage_gb = db.Column(db.Float, nullable=False, default=0)
    network_mb = db.Column(db.Float, nullable=False, default=0)
    def to_dict(self):
        return {"id": self.id, "resource_id": self.resource.resource_id, "recorded_at": self.recorded_at.isoformat(),
                "cpu_utilization": self.cpu_utilization, "memory_utilization": self.memory_utilization,
                "storage_gb": self.storage_gb, "network_mb": self.network_mb}

class CloudCost(db.Model):
    __tablename__ = "cloud_costs"
    id = db.Column(db.Integer, primary_key=True)
    resource_pk = db.Column(db.Integer, db.ForeignKey("cloud_resources.id", ondelete="CASCADE"), nullable=False, index=True)
    recorded_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    currency = db.Column(db.String(3), nullable=False, default="USD")
    source = db.Column(db.String(30), nullable=False, default="sample")
    def to_dict(self):
        return {"id": self.id, "resource_id": self.resource.resource_id, "recorded_at": self.recorded_at.isoformat(),
                "amount": float(self.amount), "currency": self.currency, "source": self.source}

class Anomaly(db.Model):
    __tablename__ = "anomalies"
    id = db.Column(db.Integer, primary_key=True)
    resource_pk = db.Column(db.Integer, db.ForeignKey("cloud_resources.id", ondelete="CASCADE"), nullable=False, index=True)
    detected_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    severity = db.Column(db.String(20), nullable=False, default="medium")
    description = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="open")
    resource = db.relationship("CloudResource", backref="anomalies")
    def to_dict(self):
        return {"id": self.id, "resource_id": self.resource.resource_id, "detected_at": self.detected_at.isoformat(),
                "severity": self.severity, "description": self.description, "status": self.status}

class Recommendation(db.Model):
    __tablename__ = "recommendations"
    id = db.Column(db.Integer, primary_key=True)
    resource_pk = db.Column(db.Integer, db.ForeignKey("cloud_resources.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    action = db.Column(db.String(100), nullable=False)
    reason = db.Column(db.Text, nullable=False)
    estimated_savings = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    currency = db.Column(db.String(3), nullable=False, default="USD")
    confidence = db.Column(db.Float)
    status = db.Column(db.String(20), nullable=False, default="pending")
    is_simulated = db.Column(db.Boolean, nullable=False, default=True)
    resource = db.relationship("CloudResource", backref="recommendations")
    def to_dict(self):
        return {"id": self.id, "resource_id": self.resource.resource_id, "created_at": self.created_at.isoformat(),
                "action": self.action, "reason": self.reason, "estimated_savings": float(self.estimated_savings),
                "currency": self.currency, "confidence": self.confidence, "status": self.status,
                "is_simulated": self.is_simulated}
