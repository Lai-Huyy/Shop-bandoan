export const storefrontOrigin = 'https://nicegashop.up.railway.app';

export function getNicerAccountId() {
  const id = process.env.NEXT_PUBLIC_DOIQUANAI_ACCOUNT_ID?.trim();
  return id && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
    ? id
    : undefined;
}
