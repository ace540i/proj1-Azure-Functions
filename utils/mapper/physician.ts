import moment from 'moment-timezone';

// TODO update
export const mappingPhysician = {
  staffType: 'providerType',
  firstName: 'firstName',
  middleName: 'middleName',
  lastName: 'lastName',
  fullName: (data: Record<string, unknown>): string => {
    const { firstName, middleName, lastName } = data;

    return `${firstName} ${middleName} ${lastName}`;
  },
  title: 'practiceGrpName',
  phone: 'phoneWork',
  fax: 'phoneFax',
  pgName: 'practiceGrpName',
  city: 'city',
  state: 'state',
  zip: 'zip',
  COB: '?', // TODO update
  inFacFlg: 'status',
  dateSyncedWithCorp: (): string => {
    return moment.utc().toISOString();
  },
};
