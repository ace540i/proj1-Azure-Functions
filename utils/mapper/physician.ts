import moment from 'moment-timezone';

export const mappingPhysician = {
  npi: 'npi',
  staffType: 'providerType',
  firstName: 'firstName',
  middleName: 'middleName',
  lastName: 'lastName',
  fullName: (data: Record<string, unknown>): string => {
    const { firstName, middleName, lastName } = data;
    return [firstName, middleName, lastName].filter((name) => !!name).join(' ');
  },
  title: 'salutation',
  phone: 'phoneWork',
  fax: 'phoneFax',
  pgName: 'practiceGrpName',
  city: 'city',
  state: 'state',
  zip: 'zip',
  COB: null, // TODO update when available
  inFacFlg: null, // TODO update when available
  dateSyncedWithCorp: (): string => {
    return moment.utc().seconds(0).milliseconds(0).toISOString();
  },
};
