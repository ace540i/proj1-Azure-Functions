import moment from 'moment-timezone';

/**
 * Returns and converts to a utc date based on RR's lab location timezone
 *
 * When mapping RR entities, need to convert RELEASE_DATE_TIME, COLLECTION_DATE_TIME and SPECIMEN_RECEIVE_DATE_TIME
 * from their local time to UTC time where their respective timezones are defined as follows
 * - West lab: PST - Pacific Standard Time (America/Los_Angeles)
 * - East lab: EST - Eastern time (EST)
 * - South Haven lab:  CST - Central time (America/Chicago)
 *
 * @param date represents the date to be formatted
 * @param location represents the possible locations stored for a lab
 * @param format of the passed date
 */

export const getUTCDateByLocationTimezone = (
  date: string | number | null,
  location: 'SW' | 'SE' | 'SS',
  format?: string,
): moment.Moment | null => {
  if (!date) {
    return null;
  }

  let timezone: string;

  switch (location) {
    case 'SW':
      timezone = 'America/Los_Angeles';
      break;
    case 'SE':
      timezone = 'EST';
      break;
    case 'SS':
      timezone = 'America/Chicago';
      break;
    default:
    // no default
  }

  // returns utc date based on lab timezone
  return moment.utc(moment(date, format).tz(timezone));
};
