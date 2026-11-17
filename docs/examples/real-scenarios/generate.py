from pathlib import Path
from datetime import datetime,timedelta
import json
root=Path(__file__).resolve().parent
q=[]
def add(s): q.append(s)
def val(v):
 if v is None:return 'NULL'
 if isinstance(v,bool):return 'TRUE' if v else 'FALSE'
 if isinstance(v,(int,float)):return str(v)
 return "'"+str(v).replace("'","''")+"'"
def ins(t,rows):
 for r in rows:add('INSERT INTO '+t+' VALUES ('+','.join(map(val,r))+');')
add('BEGIN; CREATE SCHEMA debug; CREATE SCHEMA growth; CREATE SCHEMA fulfillment;')
add('''CREATE TABLE debug.orders(order_id text PRIMARY KEY,status text NOT NULL,amount numeric(12,2),created_at timestamptz,channel text,app_version text);
CREATE TABLE debug.payments(payment_id text PRIMARY KEY,order_id text REFERENCES debug.orders,status text,amount numeric(12,2),paid_at timestamptz);
CREATE TABLE debug.payment_events(event_id text,order_id text REFERENCES debug.orders,attempt integer,received_at timestamptz,result text,error_code text,worker_version text,PRIMARY KEY(event_id,attempt));
COMMENT ON TABLE debug.orders IS 'Synthetic checkout records. As of 2026-11-05 12:00 UTC. pending_payment means order state not advanced; paid is advanced.';
COMMENT ON TABLE debug.payments IS 'One payment per order in this fixture; succeeded indicates payment provider confirmed funds.';
COMMENT ON TABLE debug.payment_events IS 'Persisted processing evidence only; cannot establish code root cause. duplicate_skipped means retry skipped as duplicate.';''')
for i in range(1,41):
 oid=f'D{1000+i}'; abnormal=i<=5 or i==21; success=i<=36
 channel='wallet' if i<=20 or 31<=i<=36 else 'card'; version='2.8.1' if i<=20 else '2.8.0'; amount=199 if channel=='wallet' else 299
 t=datetime(2026,11,4,10)+timedelta(minutes=i)
 ins('debug.orders',[(oid,'pending_payment' if abnormal or not success else 'paid',amount,t.isoformat()+'Z',channel,version)])
 ins('debug.payments',[(f'P{1000+i}',oid,'succeeded' if success else 'failed',amount,(t+timedelta(minutes=1)).isoformat()+'Z' if success else None)])
 if success:
  if i<=5:
   ins('debug.payment_events',[(f'E{1000+i}',oid,1,(t+timedelta(minutes=1,seconds=2)).isoformat()+'Z','update_failed','ORDER_UPDATE_TIMEOUT','2.8.1'),(f'E{1000+i}',oid,2,(t+timedelta(minutes=3)).isoformat()+'Z','duplicate_skipped',None,'2.8.1')])
  elif i==21:ins('debug.payment_events',[(f'E{1000+i}',oid,1,(t+timedelta(minutes=1,seconds=2)).isoformat()+'Z','retry_scheduled','QUEUE_UNAVAILABLE','2.8.0')])
  else:ins('debug.payment_events',[(f'E{1000+i}',oid,1,(t+timedelta(minutes=1,seconds=2)).isoformat()+'Z','applied',None,version)])
add('''CREATE TABLE growth.customers(customer_id text PRIMARY KEY,acquisition_channel text);
CREATE TABLE growth.orders(order_id text PRIMARY KEY,customer_id text REFERENCES growth.customers,paid_at timestamptz,status text,paid_amount numeric(12,2),campaign_id text,primary_category text);
CREATE TABLE growth.refunds(refund_id text PRIMARY KEY,order_id text REFERENCES growth.orders,amount numeric(12,2),status text,refunded_at timestamptz);
COMMENT ON TABLE growth.orders IS 'Synthetic orders; all timestamps UTC; observation cutoff 2026-11-05 00:00 UTC. Campaign AUTUMN26 runs [2026-10-01,2026-10-11). New customer = first ever successfully paid order in campaign dates; campaign cohort determined by that first order campaign_id. Exclude customers whose first paid order is fully refunded at cutoff. Require first_paid_at + 30 days <= cutoff. Repeat = another paid order after first and within 30 days, with positive paid_amount minus completed refunds at cutoff. primary_category is the single primary category of an order. Observational comparison, not causal.';
COMMENT ON TABLE growth.refunds IS 'Only completed refunds at or before observation cutoff count. Multiple refunds can apply to one order; aggregate before joining.';''')
idx=0
for cohort,beauty,home,bret,hret in [('campaign',80,40,16,20),('organic',40,80,8,40)]:
 for cat,n,r in [('美妆',beauty,bret),('家居',home,hret)]:
  for j in range(n):
   idx+=1;cid=f'C{idx:04}';oid=f'G{idx:04}';t=datetime(2026,10,1+(j%4),12);camp='AUTUMN26' if cohort=='campaign' else None
   ins('growth.customers',[(cid,'活动广告' if camp else '自然访问')]);ins('growth.orders',[(oid,cid,t.isoformat()+'Z','paid',100,camp,cat)])
   if j<r:ins('growth.orders',[(oid+'R',cid,(t+timedelta(days=10)).isoformat()+'Z','paid',120,None,cat)])
   elif j<r+2:
    ins('growth.orders',[(oid+'R',cid,(t+timedelta(days=10)).isoformat()+'Z','paid',120,None,cat)])
    ins('growth.refunds',[(oid+'F1',oid+'R',70,'completed',(t+timedelta(days=12)).isoformat()+'Z'),(oid+'F2',oid+'R',50,'completed',(t+timedelta(days=13)).isoformat()+'Z')])
for group,n in [('immature_campaign',12),('immature_organic',12),('returning',10),('first_refunded',8)]:
 for j in range(n):
  idx+=1;cid=f'C{idx:04}';oid=f'G{idx:04}';camp=None if group=='immature_organic' else 'AUTUMN26';t=datetime(2026,10,8,12) if group.startswith('immature') else datetime(2026,10,2,12)
  ins('growth.customers',[(cid,'自然访问' if camp is None else '活动广告')]);ins('growth.orders',[(oid,cid,t.isoformat()+'Z','paid',100,camp,'美妆')])
  if group=='returning':ins('growth.orders',[(oid+'OLD',cid,'2026-09-10T12:00:00Z','paid',100,None,'美妆')])
  if group=='first_refunded':ins('growth.refunds',[(oid+'F',oid,100,'completed','2026-10-05T12:00:00Z')])
add('''CREATE TABLE fulfillment.orders(order_id text PRIMARY KEY,status text,paid_at timestamptz,presale boolean,refund_status text,manual_hold boolean,warehouse_id text);
CREATE TABLE fulfillment.order_items(order_id text REFERENCES fulfillment.orders,sku text,quantity integer,PRIMARY KEY(order_id,sku));
CREATE TABLE fulfillment.inventory(warehouse_id text,sku text,on_hand integer,reserved integer,snapshot_at timestamptz,PRIMARY KEY(warehouse_id,sku));
CREATE TABLE fulfillment.shipments(order_id text PRIMARY KEY REFERENCES fulfillment.orders,shipped_at timestamptz);
CREATE TABLE fulfillment.warehouses(warehouse_id text PRIMARY KEY,name text);
COMMENT ON TABLE fulfillment.orders IS 'Synthetic fulfillment snapshot at 2026-11-05 12:00 UTC. Awaiting shipment candidates: paid >48 hours ago; status paid; no shipment; exclude presale, any refund_status other than none, manual_hold. paid_at is payment confirmation time.';
COMMENT ON TABLE fulfillment.inventory IS 'Inventory snapshot only. Available = on_hand - reserved at the assigned warehouse. All order lines must have inventory and enough available quantity. Missing inventory is unknown, not zero. This is a manual review lead, not proof of executable allocation or shipment cause.';''')
ins('fulfillment.warehouses',[('W1','华东仓'),('W2','华南仓')])
for i in range(1,13):
 ins('fulfillment.orders',[(f'O{2000+i}','cancelled' if i==12 else 'paid','2026-11-05T00:00:00Z' if i==11 else '2026-11-02T12:00:00Z',i==7,'completed' if i==8 else 'none',i==9,'W2' if i in [3,4] else 'W1')])
items=[(1,'SKU-A',2),(2,'SKU-A',3),(3,'SKU-B',4),(4,'SKU-C',3),(5,'SKU-D',2),(6,'SKU-A',1),(6,'SKU-E',1)]+[(i,'SKU-A',1) for i in range(7,13)]
ins('fulfillment.order_items',[(f'O{2000+i}',sku,n) for i,sku,n in items]);ins('fulfillment.shipments',[('O2010','2026-11-03T12:00:00Z')])
ins('fulfillment.inventory',[('W1','SKU-A',30,10,'2026-11-05T12:00:00Z'),('W2','SKU-B',12,2,'2026-11-05T12:00:00Z'),('W2','SKU-C',8,6,'2026-11-05T12:00:00Z'),('W1','SKU-E',5,5,'2026-11-05T12:00:00Z')])
add('COMMIT;')
(root/'seed.sql').write_text('\n'.join(q)+'\n')
(root/'expected.json').write_text(json.dumps({'debug':{'successfulPayments':36,'anomalies':6,'amount':1294,'wallet_281':{'anomalies':5,'paid':20},'card_280':{'anomalies':1,'paid':10},'wallet_280':{'anomalies':0,'paid':6}},'growth':{'asOf':'2026-11-05T00:00:00Z','campaign':{'new':120,'repeat':36,'rate':0.3},'organic':{'new':120,'repeat':48,'rate':0.4},'beauty':{'campaign':[80,16],'organic':[40,8]},'home':{'campaign':[40,20],'organic':[80,40]},'excluded':{'incompleteWindow':24,'priorPaidCustomer':10,'fullyRefundedFirst':8}},'fulfillment':{'candidateCount':6,'stockSufficient':['O2001','O2002','O2003'],'shortage':['O2004','O2006'],'unknown':['O2005'],'warehouses':{'W1':2,'W2':1}}},ensure_ascii=False,indent=2)+'\n')
print('Generated deterministic SQL with 3 schemas, 11 tables and synthetic records only')
