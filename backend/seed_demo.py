from datetime import datetime, timezone, timedelta
from decimal import Decimal
from app import create_app, db
from app.models import CloudResource, ResourceMetric, CloudCost, Anomaly, Recommendation

app = create_app()
with app.app_context():
    db.create_all()
    if CloudResource.query.first():
        print("Resources already exist; seed skipped.")
        raise SystemExit(0)
    r1 = CloudResource(resource_id="AWS-101", provider="AWS", resource_type="Virtual Machine", region="ap-south-1")
    r2 = CloudResource(resource_id="AZ-201", provider="AZURE", resource_type="App Service", region="Central India")
    db.session.add_all([r1, r2]); db.session.flush()
    now = datetime.now(timezone.utc)
    db.session.add_all([
        ResourceMetric(resource=r1, recorded_at=now-timedelta(hours=2), cpu_utilization=15, memory_utilization=35, storage_gb=120, network_mb=450),
        ResourceMetric(resource=r2, recorded_at=now-timedelta(hours=1), cpu_utilization=78, memory_utilization=72, storage_gb=80, network_mb=620),
        CloudCost(resource=r1, recorded_at=now-timedelta(days=1), amount=Decimal("12.50"), currency="USD", source="sample"),
        CloudCost(resource=r2, recorded_at=now-timedelta(days=1), amount=Decimal("31.20"), currency="USD", source="sample"),
        Anomaly(resource=r1, severity="low", description="Illustrative low CPU utilization observation.", status="open"),
        Recommendation(resource=r1, action="Review instance size", reason="Illustrative suggestion only; verify workload before acting.", estimated_savings=Decimal("5.00"), currency="USD", confidence=0.65, is_simulated=True)
    ])
    db.session.commit()
    print("Inserted illustrative demo records, not live cloud data.")
