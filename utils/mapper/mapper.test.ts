import { mapToObject, MapperObject } from './mapper';

describe('Method: mapToObject()', () => {
  it('should return mapped object', async () => {
    const mapping: MapperObject = {
      setId: 'setid',
      test: 'test',
      location: (data: Record<string, any>): number => data.location,
    };

    const source: unknown = {
      setid: 1,
      test: 'My test',
      location: 3,
    };

    const destination: unknown = {
      setId: 1,
      test: 'My test',
      location: 3,
    };

    expect(mapToObject<unknown>(mapping, source)).toMatchObject(destination);
  });

  it('should return mapped object without value unmapped', async () => {
    const mapping: MapperObject = {
      setId: 'setid',
      test: 'test',
    };

    const source: unknown = {
      setid: 1,
      test: 'My test',
      location: 3,
    };

    const destination: unknown = {
      setId: 1,
      test: 'My test',
    };

    expect(mapToObject<unknown>(mapping, source)).toMatchObject(destination);
  });

  it('should return empty object if nothing is passed in params', async () => {
    expect(mapToObject<unknown>({}, {})).toMatchObject({});
  });

  it('should return empty object if source is empty', async () => {
    const mapping: MapperObject = {
      setId: 'setid',
      test: 'test',
    };

    expect(mapToObject<unknown>(mapping, {})).toMatchObject({});
  });

  it('should return empty object if mapping is empty', async () => {
    const source: unknown = {
      setid: 1,
      test: 'My test',
      location: 3,
    };

    expect(mapToObject<unknown>({}, source)).toMatchObject({});
  });
});
