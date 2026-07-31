export type GrantValues = {
  extraVehicles: number;
  extraFileStorageBytes: number;
};

export type UserGrant = {
  name: string;
  description: string | null;

  grantedAt: Date;
  expiresAt: Date | null;

  grantedValues: GrantValues;
};
