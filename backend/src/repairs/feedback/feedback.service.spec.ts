import { RepairFeedbackService } from './feedback.service';
import { newToken } from './feedback-core';
import { PrismaService } from '../../prisma/prisma.service';
import { EventsService } from '../../events/events.service';

describe('RepairFeedbackService', () => {
  const token = newToken();
  const repair = {id:'repair', customerId:'customer', caseNumber:'R-1'};
  let tx: any, service: RepairFeedbackService, publish: jest.Mock;
  beforeEach(()=>{
    tx = {$queryRaw:jest.fn().mockResolvedValue([{repairCaseId:repair.id,expiresAt:new Date(Date.now()+60000),submittedAt:null}]), $executeRaw:jest.fn().mockResolvedValue(1), repairCase:{findUniqueOrThrow:jest.fn().mockResolvedValue(repair)}, customer:{findUnique:jest.fn().mockResolvedValue({mobile:'09123456789'})},customerActivity:{create:jest.fn().mockResolvedValue({id:'activity'})}};
    publish=jest.fn().mockResolvedValue(undefined);
    const prisma={...tx,$transaction:jest.fn(async callback=>callback(tx))};
    service=new RepairFeedbackService(prisma as unknown as PrismaService,{publishCustomerEvent:publish} as unknown as EventsService);
  });
  it('does not expose identifiers',async()=>expect(await service.getPublic(token)).toEqual({available:true}));
  it('rejects malformed tokens before querying',async()=>{await expect(service.getPublic('bad')).rejects.toThrow();expect(tx.$queryRaw).not.toHaveBeenCalled();});
  it('rejects expired and used invitations',async()=>{tx.$queryRaw.mockResolvedValueOnce([{expiresAt:new Date(0),submittedAt:null}]);await expect(service.getPublic(token)).rejects.toThrow();tx.$queryRaw.mockResolvedValueOnce([{expiresAt:new Date(Date.now()+60000),submittedAt:new Date()}]);await expect(service.getPublic(token)).rejects.toThrow();});
  it('rejects invalid ratings and oversized text',async()=>{for(const rating of [0,6,1.5,NaN])await expect(service.submit(token,rating)).rejects.toThrow();await expect(service.submit(token,3,'x'.repeat(2001))).rejects.toThrow();expect(tx.$executeRaw).not.toHaveBeenCalled();});
  it('saves feedback and creates CRM note',async()=>{expect(await service.submit(token,2,' complaint ')).toEqual({submitted:true});expect(tx.customerActivity.create).toHaveBeenCalledWith({data:expect.objectContaining({customerId:'customer',relatedRepairId:'repair',body:'complaint'})});expect(publish).toHaveBeenCalled();});
  it('does not create duplicate CRM activities when conditional update loses race',async()=>{tx.$executeRaw.mockResolvedValueOnce(0);await expect(service.submit(token,5)).rejects.toThrow();expect(tx.customerActivity.create).not.toHaveBeenCalled();expect(publish).not.toHaveBeenCalled();});
  it('generates a single delivered invitation and ignores duplicate creation',async()=>{const job=await service.prepare(tx,repair,'DELIVERED');expect(job?.message).toMatch(/\/feedback\/[a-f0-9]{64}/);tx.$executeRaw.mockResolvedValueOnce(0);expect(await service.prepare(tx,repair,'DELIVERED')).toBeNull();});
});
