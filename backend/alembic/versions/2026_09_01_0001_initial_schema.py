"""Initial CyberLens database schema with real dataset fields and tables.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-09-01

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Assets table
    op.create_table(
        "assets",
        sa.Column("id", sa.String(), nullable=False, primary_key=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("asset_type", sa.String(), nullable=False),
        sa.Column("criticality", sa.String(), nullable=False),
        sa.Column("flagged_for_review", sa.Boolean(), nullable=False, default=False),
        sa.Column("review_reason", sa.String(), nullable=True),
        sa.Column("owner", sa.String(), nullable=True),
        sa.Column("ip_address", sa.String(), nullable=True),
        sa.Column("hostname", sa.String(), nullable=True),
        sa.Column("cloud_id", sa.String(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
    )

    # Vulnerabilities table (including real dataset fields: is_kev, epss_percentile, cwe_id)
    op.create_table(
        "vulnerabilities",
        sa.Column("id", sa.String(), nullable=False, primary_key=True),
        sa.Column("cve_id", sa.String(), nullable=True, index=True),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("severity", sa.String(), nullable=False, default="MEDIUM"),
        sa.Column("cvss_score", sa.Float(), nullable=False, default=0.0),
        sa.Column("epss_score", sa.Float(), nullable=True, default=0.0),
        sa.Column("epss_percentile", sa.Float(), nullable=True, default=0.0),
        sa.Column("is_kev", sa.Boolean(), nullable=False, default=False),
        sa.Column("kev_date_added", sa.Date(), nullable=True),
        sa.Column("cwe_id", sa.String(), nullable=True),
        sa.Column("affected_asset_id", sa.String(), sa.ForeignKey("assets.id", ondelete="SET NULL"), nullable=True),
        sa.Column("source", sa.String(), nullable=False, default="synthetic"),
        sa.Column("raw_data", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
    )

    # Controls table
    op.create_table(
        "controls",
        sa.Column("id", sa.String(), nullable=False, primary_key=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("category", sa.String(), nullable=False, default="GENERAL"),
        sa.Column("cost_inr", sa.Float(), nullable=False, default=0.0),
        sa.Column("efficacy", sa.Float(), nullable=False, default=0.5),
        sa.Column("status", sa.String(), nullable=False, default="PROPOSED"),
        sa.Column("mitre_technique_ids", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
    )

    # EPSS Scores table
    op.create_table(
        "epss_scores",
        sa.Column("cve_id", sa.String(), nullable=False, primary_key=True, index=True),
        sa.Column("score_date", sa.Date(), nullable=False, primary_key=True),
        sa.Column("epss_score", sa.Float(), nullable=False, default=0.0),
        sa.Column("percentile", sa.Float(), nullable=False, default=0.0),
    )

    # Attack Techniques table
    op.create_table(
        "attack_techniques",
        sa.Column("technique_id", sa.String(), nullable=False, primary_key=True, index=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("tactic", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
    )

    # Industry Loss Priors table
    op.create_table(
        "industry_loss_priors",
        sa.Column("industry", sa.String(), nullable=False, primary_key=True, index=True),
        sa.Column("attack_pattern", sa.String(), nullable=False, primary_key=True, default="GENERAL"),
        sa.Column("frequency_pct", sa.Float(), nullable=False, default=0.35),
        sa.Column("avg_cost_per_record", sa.Float(), nullable=True, default=15000.0),
        sa.Column("source", sa.String(), nullable=False, default="DBIR/IBM"),
        sa.Column("source_year", sa.Integer(), nullable=False, default=2024),
    )

    # Ingestion Logs table
    op.create_table(
        "ingestion_logs",
        sa.Column("id", sa.String(), nullable=False, primary_key=True),
        sa.Column("source", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("records_processed", sa.Integer(), nullable=False, default=0),
        sa.Column("records_failed", sa.Integer(), nullable=False, default=0),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("timestamp", sa.DateTime(timezone=True), nullable=True),
    )

    # Risk Snapshots table
    op.create_table(
        "risk_snapshots",
        sa.Column("id", sa.String(), nullable=False, primary_key=True),
        sa.Column("eal_inr", sa.Float(), nullable=False),
        sa.Column("var_95_inr", sa.Float(), nullable=False),
        sa.Column("rosi", sa.Float(), nullable=True),
        sa.Column("currency", sa.String(), nullable=False, default="INR"),
        sa.Column("confidence", sa.String(), nullable=False, default="HIGH"),
        sa.Column("total_assets", sa.Integer(), nullable=False, default=0),
        sa.Column("total_vulnerabilities", sa.Integer(), nullable=False, default=0),
        sa.Column("business_units", sa.JSON(), nullable=True),
        sa.Column("asset_breakdown", sa.JSON(), nullable=True),
        sa.Column("computed_at", sa.DateTime(timezone=True), nullable=True),
    )

    # Ledger Entries table
    op.create_table(
        "ledger_entries",
        sa.Column("id", sa.String(), nullable=False, primary_key=True),
        sa.Column("seq", sa.Integer(), nullable=False, autoincrement=True, unique=True),
        sa.Column("entry_type", sa.String(), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=True),
        sa.Column("payload_hash", sa.String(), nullable=False),
        sa.Column("previous_hash", sa.String(), nullable=True),
        sa.Column("block_hash", sa.String(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("ledger_entries")
    op.drop_table("risk_snapshots")
    op.drop_table("ingestion_logs")
    op.drop_table("industry_loss_priors")
    op.drop_table("attack_techniques")
    op.drop_table("epss_scores")
    op.drop_table("controls")
    op.drop_table("vulnerabilities")
    op.drop_table("assets")
