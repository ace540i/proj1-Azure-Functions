import { Context } from '@azure/functions';
import nodemailer from 'nodemailer';

export const sendEmail = async (context: Context): Promise<void> => {
  context.log.info('setting up transport: ');
  const transporter = nodemailer.createTransport({
    host: 'mailhost.spectraeastnj.com',
    //host: "smtp.fmcna.com.",
    port: 25,
    secure: false,
    logger: true,
    debug: true,
    ignoreTLS: true, // add this
  });

  const message = {
    from: 'Siva K <siva.kudithipudi@fmc-na.com>',

    // Comma separated list of recipients
    to: 'plac support <spectra.placsupport@fmc-na.com>',

    // Subject of the message
    subject: 'Testing nodejs email client',

    // plaintext body
    text: 'Hello to myself!',

    // HTML body
    html:
      '<p><b>Hello</b> to myself <img src="cid:note@example.com"/></p>' + '</br></br></br></br>' + '#ENCRYPT EMAIL#',
  };

  try {
    const info = await transporter.sendMail(message);
  } catch (e) {
    context.log.error(`Error sending email ${e.message}.`);
    throw e;
  }
};
