import { z } from 'zod';

export const custodyUpdateSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    inCustody: z.boolean(),
    custodyTagNumber: z.string().trim().min(2).max(50),
    deskLocation: z.string().trim().min(2).max(100)
  })
});
