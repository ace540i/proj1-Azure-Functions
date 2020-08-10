import { AzureFunction, Context } from '@azure/functions';

const serviceBusTopicTrigger: AzureFunction = async function (context: Context, mySbMsg: any): Promise<void> {
  context.log('[ServiceBus] topic trigger function processed message', mySbMsg);

  console.info('-----');
  console.info('Entered Tier Classification Function with message from Service Bus:');
  console.log(mySbMsg);
  console.info('-----');
};

export default serviceBusTopicTrigger;
