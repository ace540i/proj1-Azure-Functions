import { AzureFunction, Context } from '@azure/functions';
import { sendEmail } from './send-email';

const emailSender: AzureFunction = async function (context: Context): Promise<void> {
  const timeStamp = new Date().toISOString();
  context.log.info('Executing function EmailSender at:', timeStamp);

  try {
    await sendEmail(context);
  } catch (e) {
    context.log.error(`Error sending email ${e.message}.`);
  }
};

export default emailSender;
