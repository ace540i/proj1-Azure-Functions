import { IResult } from 'mssql';
import { ResultDataDTO } from '../../types';
import { getClient } from '../../services/mssql';

/**
 * Persist all non eligible test records into NonEligibleTests table with valid rejection reason.
 * @param testResult - one alert record message that didn't qualify for alert call application
 */
export const saveNonEligibleTest = async (testResult: ResultDataDTO): Promise<IResult<any>> => {
  try {
    //get connection pool instance for PLAC SQL server DB
    const client = await getClient();

    //incase of DB connection issue throw an error and let the Azure function handle the error flow
    if (!client || !client.connected) {
      throw new Error('connection couldn not be established for PLAC DB');
    }

    //TBD: currently the table is not designed completely.
    //This table might have additional fields or store the data as a json object in one field and have additiona field for rejected reason?
    const result = await client.request().query(
      `INSERT INTO
          NonEligibleTests(
              RequisitionId,
              AccessionNumber,
              FacilityId,
              PatientId,
              OrderTestCode,
              OrderTestName,
              RejectionReason,
              TimeCreated
          )
        VALUES(
          '${testResult.requisitionId}',
          '${testResult.accessionNo}',
          '${testResult.hlabFacilityNum}',
          '${testResult.patientId}',
          '${testResult.compoundTestCode}',
          '${testResult.testName}',
          'TBD',
          CURRENT_TIMESTAMP
        )`,
    );

    return result;
  } catch (e) {
    console.log('error while persisting non-eligible-test record: ', e.message);
    //Azure function will handle the error flow
    throw e;
  }
};
