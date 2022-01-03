import { AzureFunction, Context } from '@azure/functions';
import { getInContactDetails, listCallLogsByStatus, updateCallLog } from '../services/api-client';
import { IIncontactCallLogDTO } from '../types/InContactCallLog';
import { InContactCallStatusEnum } from '../types/InContactCallStatusEnum';

const stateTranslator = {
  CallBack: InContactCallStatusEnum.ON_HOLD,
  EndContact: InContactCallStatusEnum.COMPLETED,
};

const timerTrigger: AzureFunction = async function (context: Context, myTimer: any): Promise<void> {
  const timeStamp = new Date().toISOString();

  console.log('Run function inContact');

  if (myTimer.isPastDue) {
    context.log('Timer function is running late!');
  }

  try {
    console.log('Sending request...');

    const data: IIncontactCallLogDTO[] = await listCallLogsByStatus([
      InContactCallStatusEnum.INITIATED,
      InContactCallStatusEnum.PENDING,
      InContactCallStatusEnum.ONGOING,
      InContactCallStatusEnum.ON_HOLD,
      InContactCallStatusEnum.REQUESTED,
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
    context.log.verbose(`Error while executing call logs fetch: ${JSON.stringify(error.message)}`);
  }

  context.log('Timer trigger function ran!', timeStamp);
};

export default timerTrigger;
