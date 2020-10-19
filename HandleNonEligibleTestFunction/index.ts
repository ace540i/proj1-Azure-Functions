import { AzureFunction, Context } from '@azure/functions';
import { saveNonEligibleTest } from './utils/save-non-eligible-test';
import { INonEligibleMessage } from '../types/INonEligibleMessage';

/**
 * This azure function is triggered when the service bus topic, sbt-noneligible-test receives a message.
 * This function consumes the message using scubscription, sbs-noneligible-test.
 * These records come from following qualifying rules,
 * 1. When loading alert records from RR/Hub and loading rules determined that the record is not PLACABLE.
 * 2. When handling cancelled records if it's determined these are non PLACALBE.
 * 3. When Tier classification rules determined that the record is non PLACABLE.
 * @param context - Azure function runtime context with all bindings specified in function.json
 * @param mySbMsg - message(s) from sbt-noneligible-test topic.
 */
const handleNonEligibleTest: AzureFunction = async function (
  context: Context,
  nonEligibleMessage: INonEligibleMessage,
): Promise<void> {
  context.log('ServiceBus topic NonEligibleTest trigger function processing message', nonEligibleMessage);
  try {
    const result = await saveNonEligibleTest(nonEligibleMessage);

    context.log(`result of saving NonEligibleTest: ${JSON.stringify(result)}`);
  } catch (e) {
    console.log(`Error in processing NonEligibleTest record: ${e.message}`);
    // upon error, Azure function is setup to retry processing a set number of times and move the message to DEAD-LETTER queue
    throw e;
  }
};

export default handleNonEligibleTest;
