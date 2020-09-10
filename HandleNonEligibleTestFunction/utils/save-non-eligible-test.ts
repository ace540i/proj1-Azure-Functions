import { IResult } from 'mssql';
import { getClient } from '../../services/mssql';
import { INonEligibleMessage } from '../../types/INonEligibleMessage';

/**
 * Persist all non eligible test records into NonEligibleTests table with valid rejection reason.
 * @param testResult - one alert record message that didn't qualify for alert call application
 */
export const saveNonEligibleTest = async (nonEligibleMessage: INonEligibleMessage): Promise<IResult<any>> => {
  try {
    //get connection pool instance for PLAC SQL server DB
    const client = await getClient();

    //incase of DB connection issue throw an error and let the Azure function handle the error flow
    if (!client || !client.connected) {
      throw new Error('connection couldn not be established for PLAC DB');
    }

    if (nonEligibleMessage.resultData.length === 0) throw new Error('ResultData is empty');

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
              RREntityJSON,
              RejectionReason,
              TimeCreated
          )
        VALUES(
          '${nonEligibleMessage.resultData[0].requisitionId}',
          '${nonEligibleMessage.resultData[0].accessionNo}',
          '${nonEligibleMessage.resultData[0].receivingFacility1}',
          '${nonEligibleMessage.resultData[0].patientId}',
          '${nonEligibleMessage.resultData[0].compoundTestCode}',
          '${JSON.stringify(nonEligibleMessage.resultData)}',
          '${nonEligibleMessage.reason}',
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
