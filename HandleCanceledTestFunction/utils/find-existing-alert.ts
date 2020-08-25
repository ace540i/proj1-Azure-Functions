import { ResultDataDTO } from '../../types';
import { getClient } from '../../services/mssql';

export const findExistingAlertForTestResult = async (
  testResult: ResultDataDTO,
): Promise<null | Record<string, unknown>> => {
  const client = await getClient();

  if (!client || !client.connected) return null;

  const result = await client.request().query(
    `SELECT
        *
      FROM
        ACAlerts
      WHERE
        RequisitionId = '${testResult.requisitionId}'
        AND PatientId = '${testResult.patientId}'
        AND AccessionNumber = '${testResult.accessionNo}'
        AND OrderTestCode = '${testResult.testCode}'
        AND OrderMethod = '${testResult.orderMethod}';`,
  );

  return result.recordset[0] ? ((result.recordset[0] as unknown) as Record<string, unknown>) : null;
};
