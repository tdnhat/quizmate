export function parseEntityId(value: string | undefined): number | undefined {
    if (!value || !/^[1-9]\d*$/.test(value)) return undefined;

    const id = Number(value);
    return id <= 2_147_483_647 ? id : undefined;
}
