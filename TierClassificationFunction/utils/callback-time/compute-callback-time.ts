import moment from 'moment';
import { IFacilityDetails } from '../../../types/IFacilityDetails';
import { setDefaultTimeZoneIfEmpty } from './default-timezone';
import { getTier } from './get-tier';
import {
  timeCloseProvided,
  isBeforeCloseTime,
  getCloseTime,
  isBeforeOpenTime,
  getNextOpenTime,
} from './open-close-time';
import { getCurrentTime } from './utils';

export const computeCallbackTime = (tier: number, patientType: number, facility: IFacilityDetails): string => {
  let callBackByTime = '';

  facility.timeZone = setDefaultTimeZoneIfEmpty(facility);

  switch (getTier(tier, patientType)) {
    case '1':
      if (timeCloseProvided(facility)) {
        if (isBeforeCloseTime(getCurrentTime(), moment(getCloseTime(facility)).format('YYYY-MM-DD HH:mm:ss'))) {
          if (
            isBeforeCloseTime(
              moment(getCurrentTime()).add(1, 'hours').format('YYYY-MM-DD HH:mm:ss'),
              moment(getCloseTime(facility)).format('YYYY-MM-DD HH:mm:ss'),
            )
          ) {
            callBackByTime = moment(getCurrentTime()).utc().add(1, 'hours').format('YYYY-MM-DD HH:mm:ss').toString();
          } else {
            callBackByTime = moment(getCloseTime(facility)).utc().format('YYYY-MM-DD HH:mm:ss');
          }
        } else {
          callBackByTime = moment(getNextOpenTime(facility))
            .utc()
            .add(1, 'days')
            .add(1, 'hours')
            .format('YYYY-MM-DD HH:mm:ss')
            .toString();
        }
      } else {
        if (isBeforeOpenTime(getCurrentTime())) {
          if (isBeforeOpenTime(moment(getCurrentTime()).add(1, 'hours').format('YYYY-MM-DD HH:mm:ss'))) {
            callBackByTime = moment(`${moment(getCurrentTime()).utc().format('YYYY-MM-DD')} 10:30:00`)
              .utc()
              .format('YYYY-MM-DD HH:mm:ss');
          } else {
            callBackByTime = moment(getCurrentTime()).utc().add(1, 'hours').format('YYYY-MM-DD HH:mm:ss').toString();
          }
        } else {
          callBackByTime = moment(getNextOpenTime(facility))
            .utc()
            .add(1, 'days')
            .add(1, 'hours')
            .format('YYYY-MM-DD HH:mm:ss')
            .toString();
        }
      }
      return callBackByTime;
    case '2':
      if (timeCloseProvided(facility)) {
        if (isBeforeCloseTime(getCurrentTime(), moment(getCloseTime(facility)).format('YYYY-MM-DD HH:mm:ss'))) {
          callBackByTime = moment(`${moment(getCurrentTime()).utc().format('YYYY-MM-DD')} 10:30:00`)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss');
        } else {
          callBackByTime = moment(getCloseTime(facility)).utc().format('YYYY-MM-DD HH:mm:ss');
        }
      } else {
        if (isBeforeOpenTime(moment(getCurrentTime()).utc().format('YYYY-MM-DD HH:mm:ss'))) {
          callBackByTime = moment(`${moment(getCurrentTime()).utc().format('YYYY-MM-DD')} 10:30:00`)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss');
        } else {
          callBackByTime = moment(`${moment(getCurrentTime()).utc().add(1, 'days').format('YYYY-MM-DD')} 10:30:00`)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss');
        }
      }
      return callBackByTime;
    case 'aki':
      if (timeCloseProvided(facility)) {
        if (isBeforeCloseTime(getCurrentTime(), moment(getCloseTime(facility)).format('YYYY-MM-DD HH:mm:ss'))) {
          if (
            isBeforeCloseTime(
              moment(getCurrentTime()).add(4, 'hours').format('YYYY-MM-DD HH:mm:ss'),
              moment(getCloseTime(facility)).format('YYYY-MM-DD HH:mm:ss'),
            )
          ) {
            callBackByTime = moment(getCurrentTime()).utc().add(4, 'hours').format('YYYY-MM-DD HH:mm:ss');
          } else {
            callBackByTime = moment(getCloseTime(facility)).utc().format('YYYY-MM-DD HH:mm:ss');
          }
        } else {
          callBackByTime = moment(`${moment(getCurrentTime()).utc().add(1, 'days').format('YYYY-MM-DD')} 10:30:00`)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss');
        }
      } else {
        if (isBeforeOpenTime(moment(getCurrentTime()).format('YYYY-MM-DD HH:mm:ss'))) {
          callBackByTime = moment(`${moment(getCurrentTime()).utc().format('YYYY-MM-DD')} 10:30:00`)
            .utc()
            .format('YYYY-MM-DD HH:mm:ss');
        } else {
          callBackByTime = moment(getNextOpenTime(facility))
            .utc()
            .add(1, 'days')
            .add(4, 'hours')
            .format('YYYY-MM-DD HH:mm:ss')
            .toString();
        }
      }
      return callBackByTime;
    default:
      return callBackByTime;
  }
};
