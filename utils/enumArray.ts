export const enumValueToIndex = (list: Array<string>, value: string) => list.findIndex((x) => x === value);
export const enumIndexToValue = (list: Array<string>, value: number) => list[value];
