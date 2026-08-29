from typing import Dict, Any, List
from pydantic import BaseModel

class RequirementMapping(BaseModel):
    req_id: str
    title: str
    description: str
    category: str
    mapped_control_categories: List[str]

class FrameworkDefinition(BaseModel):
    id: str
    name: str
    version: str
    revision_date: str
    description: str
    requirements: List[RequirementMapping]

FRAMEWORKS_REGISTRY: Dict[str, FrameworkDefinition] = {
    "iso27001": FrameworkDefinition(
        id="iso27001",
        name="ISO/IEC 27001:2022",
        version="2022",
        revision_date="2022-10-25",
        description="International standard for Information Security Management Systems (ISMS).",
        requirements=[
            RequirementMapping(
                req_id="A.5.15",
                title="Access Control",
                description="Rules to control physical and logical access to information and assets.",
                category="IAM",
                mapped_control_categories=["IAM"]
            ),
            RequirementMapping(
                req_id="A.8.8",
                title="Management of Technical Vulnerabilities",
                description="Information about technical vulnerabilities of information systems in use shall be obtained.",
                category="PATCHING",
                mapped_control_categories=["PATCHING", "EDR"]
            ),
            RequirementMapping(
                req_id="A.8.9",
                title="Configuration Management",
                description="Configurations, including security configurations, of hardware, software, services and networks shall be established.",
                category="CSPM",
                mapped_control_categories=["CSPM"]
            ),
            RequirementMapping(
                req_id="A.8.12",
                title="Data Leakage Prevention",
                description="Data leakage prevention measures shall be applied to systems, networks and any other devices.",
                category="DATABASE",
                mapped_control_categories=["DATABASE", "EDR"]
            )
        ]
    ),

    "nist_csf": FrameworkDefinition(
        id="nist_csf",
        name="NIST Cybersecurity Framework 2.0",
        version="2.0",
        revision_date="2024-02-26",
        description="NIST CSF 2.0 governing Govern, Identify, Protect, Detect, Respond, and Recover.",
        requirements=[
            RequirementMapping(
                req_id="PR.AA-01",
                title="Identity & Access Management",
                description="Identities and credentials are managed, authenticated, and authorized.",
                category="IAM",
                mapped_control_categories=["IAM"]
            ),
            RequirementMapping(
                req_id="DE.CM-01",
                title="Continuous Monitoring",
                description="Networks and assets are monitored to identify cybersecurity events.",
                category="EDR",
                mapped_control_categories=["EDR", "SIEM"]
            ),
            RequirementMapping(
                req_id="PR.PS-02",
                title="Software & Vulnerability Management",
                description="Software is maintained and vulnerabilities are identified and mitigated.",
                category="PATCHING",
                mapped_control_categories=["PATCHING"]
            ),
            RequirementMapping(
                req_id="PR.DS-01",
                title="Data Security at Rest & Transit",
                description="Data is protected consistent with organization risk posture.",
                category="DATABASE",
                mapped_control_categories=["DATABASE", "CSPM"]
            )
        ]
    ),

    "cis_controls": FrameworkDefinition(
        id="cis_controls",
        name="CIS Critical Security Controls v8.1",
        version="v8.1",
        revision_date="2024-05-15",
        description="Prescriptive set of cybersecurity best practices designed to stop pervasive attacks.",
        requirements=[
            RequirementMapping(
                req_id="CIS-6",
                title="Access Control Management",
                description="Use processes and tools to create, assign, manage, and revoke access credentials.",
                category="IAM",
                mapped_control_categories=["IAM"]
            ),
            RequirementMapping(
                req_id="CIS-7",
                title="Continuous Vulnerability Management",
                description="Perform vulnerability scanning and automated patch remediation.",
                category="PATCHING",
                mapped_control_categories=["PATCHING"]
            ),
            RequirementMapping(
                req_id="CIS-10",
                title="Malware Defenses",
                description="Prevent or control execution of malicious software across enterprise endpoints.",
                category="EDR",
                mapped_control_categories=["EDR"]
            ),
            RequirementMapping(
                req_id="CIS-13",
                title="Network Monitoring & Defense",
                description="Operate automated network security controls and cloud configuration posture management.",
                category="CSPM",
                mapped_control_categories=["CSPM"]
            )
        ]
    ),

    "rbi_csf": FrameworkDefinition(
        id="rbi_csf",
        name="RBI Cyber Security Framework for Banks 2023",
        version="2023",
        revision_date="2023-11-07",
        description="Reserve Bank of India cyber security guidelines for regulated financial entities.",
        requirements=[
            RequirementMapping(
                req_id="RBI-SEC-01",
                title="MFA & Privileged Access Management",
                description="Mandatory multi-factor authentication for all privileged access and administrative portals.",
                category="IAM",
                mapped_control_categories=["IAM"]
            ),
            RequirementMapping(
                req_id="RBI-SEC-04",
                title="Database Encryption & Monitoring",
                description="Protection of sensitive customer financial data at rest and in transit.",
                category="DATABASE",
                mapped_control_categories=["DATABASE"]
            ),
            RequirementMapping(
                req_id="RBI-SEC-07",
                title="SOC & EDR Real-Time Threat Detection",
                description="Deployment of 24x7 SOC monitoring and endpoint detection and response controls.",
                category="EDR",
                mapped_control_categories=["EDR"]
            ),
            RequirementMapping(
                req_id="RBI-SEC-09",
                title="Vulnerability Assessment & Patch Management",
                description="Timely application of security patches and critical vulnerability remediation.",
                category="PATCHING",
                mapped_control_categories=["PATCHING"]
            )
        ]
    ),

    "sebi_cscrf": FrameworkDefinition(
        id="sebi_cscrf",
        name="SEBI Cybersecurity & Cyber Resiliency Framework (CSCRF) 2023",
        version="2023",
        revision_date="2023-08-20",
        description="SEBI guidelines governing securities market infrastructure and stock exchanges.",
        requirements=[
            RequirementMapping(
                req_id="SEBI-CSCRF-1.2",
                title="Identity Access Management & Zero Trust",
                description="Enforce strict RBAC, MFA, and least-privilege access across trading infrastructure.",
                category="IAM",
                mapped_control_categories=["IAM"]
            ),
            RequirementMapping(
                req_id="SEBI-CSCRF-3.1",
                title="Endpoint & Server Protection",
                description="Continuous host intrusion detection, EDR agents, and memory protection.",
                category="EDR",
                mapped_control_categories=["EDR"]
            ),
            RequirementMapping(
                req_id="SEBI-CSCRF-4.5",
                title="Cloud Posture & API Security",
                description="Continuous monitoring of cloud infrastructure configurations and S3 bucket policies.",
                category="CSPM",
                mapped_control_categories=["CSPM"]
            ),
            RequirementMapping(
                req_id="SEBI-CSCRF-5.2",
                title="Data Governance & Encryption",
                description="Data classification, encryption of investor PII, and database activity audit logging.",
                category="DATABASE",
                mapped_control_categories=["DATABASE"]
            )
        ]
    )
}
