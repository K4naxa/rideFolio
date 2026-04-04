export type GrantValues = {
  extraVehicles: number;
  extraFileStorageBytes: number;
};

export type ClientUserGrant = {
  name: string;
  description: string | null;

  grantedAt: Date;
  expiresAt: Date | null;

  grantedValues: GrantValues;
};

export type ClientUserGrants = ClientUserGrant[];
