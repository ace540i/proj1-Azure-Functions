import { AzureFunction, Context } from '@azure/functions';
import { getInContactDetails, listCallLogsByStatus, updateCallLog } from '../services/api-client';
import { IIncontactCallLogDTO } from '../types/InContactCallLog';
import { InContactCallStatusEnum } from '../types/InContactCallStatusEnum';

const stateTranslator = {
  CallBack: InContactCallStatusEnum.CALL_BACK,
  EndContact: InContactCallStatusEnum.COMPLETE,
  Routing: InContactCallStatusEnum.ROUTING,
  Outbound: InContactCallStatusEnum.OUTBOUND,
  Active: InContactCallStatusEnum.ACTIVE, // during the call
  Hold: InContactCallStatusEnum.ON_HOLD, // during the call
};

const timerTrigger: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();

  context.log('INCONTACT - This is a test ');
  context.log.verbose('VERBOSE --- Running function HandleInContactCallFunction');
  context.log.error('ERROR --- Running function HandleInContactCallFunction');
  context.log.info('Running function HandleInContactCallFunction');

  return;

  if (myTimer.isPastDue) {
    context.log.info('Timer function is running late!');
  }

  try {
    const data: IIncontactCallLogDTO[] = await listCallLogsByStatus([
      InContactCallStatusEnum.INITIATED,
      InContactCallStatusEnum.ROUTING,
      InContactCallStatusEnum.ONGOING,
      InContactCallStatusEnum.OUTBOUND,
      InContactCallStatusEnum.ON_HOLD,
      InContactCallStatusEnum.REQUESTED,
      InContactCallStatusEnum.ACTIVE,
    ]);

    await Promise.all(
      data.map(async (callLog) => {
        const { state } = await getInContactDetails(callLog.contactId);
        let dbState = stateTranslator[state];

        if (!dbState) {
          dbState = InContactCallStatusEnum.ONGOING;
        }

        return await updateCallLog({
          ...callLog,
          callStatus: dbState,
        });
      }),
    );

    context.log.verbose(`Received response for inContact calls endpoint: ${JSON.stringify(data)}`);
  } catch (error) {
    context.log.error(`Error while executing call logs fetch: ${JSON.stringify(error.message)}`);
  }

  context.log.info('Timer trigger function ran!', timeStamp);
};

export default timerTrigger;
