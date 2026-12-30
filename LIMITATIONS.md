# AgriSense — Known Limitations

## 1. Overview

This document describes the current limitations and areas for improvement identified during the development and validation of AgriSense.

The project is under development, and some capabilities may require additional testing or refinement.

## 2. Frontend Testing

- No frontend automated test files were identified during the project inspection.
- Unit and component testing should be expanded.
- End-to-end testing should be added to validate complete user workflows.

## 3. Backend Testing

- The backend has an automated test suite covering alerts, analytics, authentication and telemetry.
- Additional integration and end-to-end tests would improve confidence in interactions between modules.
- Two lint warnings remain to be reviewed.

## 4. Monitoring and Telemetry

- Monitoring accuracy depends on the availability and quality of incoming device readings.
- Missing or delayed telemetry can affect monitoring results.
- Real-world device integration should be validated with the intended hardware and communication environment.

## 5. Alerts and Recommendations

- Alert behavior depends on configured detection rules and thresholds.
- Recommendation quality depends on the available telemetry and supporting evidence.
- Additional validation with real agricultural data would improve confidence in recommendation behavior.

## 6. Deployment

- Deployment depends on correct environment configuration and availability of the hosting infrastructure.
- HTTPS, domain configuration and external network access must be verified in the target environment.
- Backup and recovery procedures should be tested regularly.
- Container vulnerability reports require review and remediation when issues are identified.

## 7. Security

- Security depends on correct secret management and deployment configuration.
- Device-key rotation procedures should be reviewed.
- Organization-level authorization should continue to be tested across all relevant endpoints.
- Security reviews should be repeated when authentication or authorization logic changes.

## 8. Future Improvements

Potential improvements include:

- Add comprehensive frontend unit and end-to-end tests.
- Expand backend integration testing.
- Improve monitoring and observability.
- Validate recommendations using real-world agricultural datasets.
- Introduce automated backup verification.
- Review and remediate container vulnerabilities.
- Improve deployment rollback and recovery procedures.

## 9. Conclusion

AgriSense provides a foundation for agricultural monitoring and management. The limitations listed above identify areas for further validation and improvement as the project evolves.