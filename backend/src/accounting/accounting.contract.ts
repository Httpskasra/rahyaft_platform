export type AccountingEndpointKind = 'read' | 'write';

export interface AccountingEndpoint {
  operation: string;
  path: string;
  kind: AccountingEndpointKind;
  domain?: string;
  model: string;
  sourcePage: number;
  maxRows?: number;
  note?: string;
}

/**
 * Contract inventory copied from revision 27 of the Shaygan Web Service guide,
 * pages 57-59. Suspect spelling/trailing slashes are intentionally preserved
 * until the live server proves otherwise.
 */
export const ACCOUNTING_ENDPOINTS = [
  {
    operation: 'account-statements',
    path: 'Account/GetStatement',
    kind: 'read',
    domain: 'DomainStatement',
    model: 'AccountStatementHeader',
    sourcePage: 57,
  },
  {
    operation: 'accounts',
    path: 'Account/Get',
    kind: 'read',
    domain: 'DomainAccount',
    model: 'Account',
    sourcePage: 57,
    maxRows: 100,
  },
  {
    operation: 'account-details',
    path: 'Account/GetAccountDetail',
    kind: 'read',
    domain: 'DomainAccountByDetail',
    model: 'AccountByDetail',
    sourcePage: 57,
  },
  {
    operation: 'payable-cheques',
    path: 'Cheque/GetPayableList',
    kind: 'read',
    domain: 'DomainPayableChequeBook',
    model: 'PayableChequeRead',
    sourcePage: 57,
  },
  {
    operation: 'receivable-cheques',
    path: 'Cheque/GetReceivableList',
    kind: 'read',
    domain: 'DomainReceivableCheckBook',
    model: 'ReceivableChequeRead',
    sourcePage: 57,
  },
  {
    operation: 'item-kardex',
    path: 'Item/GetKardex',
    kind: 'read',
    domain: 'DomainItemKardex',
    model: 'ItemKardexHeader',
    sourcePage: 57,
  },
  {
    operation: 'items',
    path: 'Item/Get',
    kind: 'read',
    domain: 'DomainItem',
    model: 'Item',
    sourcePage: 58,
  },
  {
    operation: 'item-groups',
    path: 'ItemGroup/GetList',
    kind: 'read',
    domain: 'DomainItemGroup',
    model: 'ItemGroupGetModel',
    sourcePage: 58,
  },
  {
    operation: 'jobs',
    path: 'Job/Get',
    kind: 'read',
    domain: 'DomainJob',
    model: 'JobRead',
    sourcePage: 58,
  },
  {
    operation: 'job-statements',
    path: 'Job/GetJobStatement',
    kind: 'read',
    domain: 'DomainJobStatement',
    model: 'JobStatementHeader',
    sourcePage: 58,
  },
  {
    operation: 'job-balances',
    path: 'Job/GetJobRemainByAccount',
    kind: 'read',
    domain: 'DomainJobStatement',
    model: 'JobRemainByAccount',
    sourcePage: 58,
  },
  {
    operation: 'general-ledgers',
    path: 'Kol/GetList',
    kind: 'read',
    domain: 'DomainKol',
    model: 'KolRead',
    sourcePage: 58,
  },
  {
    operation: 'subsidiary-ledgers',
    path: 'Moin/GetList',
    kind: 'read',
    domain: 'DomainMoin',
    model: 'MoinRead',
    sourcePage: 58,
  },
  {
    operation: 'account-groups',
    path: 'Sargorooh/GetList',
    kind: 'read',
    domain: 'DomainSargorooh',
    model: 'SargoroohRead',
    sourcePage: 58,
  },
  {
    operation: 'closing-balances',
    path: 'StatementDetail/GetClosingBalance',
    kind: 'read',
    domain: 'DomainStatementDetail',
    model: 'MStatementClosingBalance',
    sourcePage: 58,
  },
  {
    operation: 'stocks',
    path: 'Stock/Get',
    kind: 'read',
    domain: 'DomainStock',
    model: 'Stock',
    sourcePage: 58,
  },
  {
    operation: 'item-balances',
    path: 'Item/GetRemain',
    kind: 'read',
    domain: 'DomainItemRemain',
    model: 'ItemRemainModel',
    sourcePage: 58,
  },
  {
    operation: 'invoices',
    path: 'Invoice/Get',
    kind: 'read',
    domain: 'DomainInvoice',
    model: 'Invoice',
    sourcePage: 58,
    maxRows: 20,
  },
  {
    operation: 'invoice-payments',
    path: 'invoicepayment/',
    kind: 'read',
    domain: 'DomainInvoicePayment',
    model: 'InvoicePayment',
    sourcePage: 58,
    note: 'The trailing slash is present in the guide and is intentionally preserved.',
  },
  {
    operation: 'documents',
    path: 'Document/Put',
    kind: 'write',
    model: 'Document',
    sourcePage: 59,
  },
  {
    operation: 'accounts',
    path: 'Account/Put',
    kind: 'write',
    model: 'Account',
    sourcePage: 59,
  },
  {
    operation: 'invoices',
    path: 'Invoice/Put',
    kind: 'write',
    model: 'Invoice',
    sourcePage: 59,
  },
  {
    operation: 'items',
    path: 'Item/Put',
    kind: 'write',
    model: 'Item',
    sourcePage: 59,
  },
  {
    operation: 'jobs',
    path: 'Job/Put',
    kind: 'write',
    model: 'Job',
    sourcePage: 59,
  },
  {
    operation: 'vouchers',
    path: 'Voucher/Put',
    kind: 'write',
    model: 'Voucher',
    sourcePage: 59,
  },
  {
    operation: 'account-groups',
    path: 'Sargorooh/Put',
    kind: 'write',
    model: 'Sargorooh',
    sourcePage: 59,
  },
  {
    operation: 'general-ledgers',
    path: 'Kol/Put',
    kind: 'write',
    model: 'Kol',
    sourcePage: 59,
  },
  {
    operation: 'subsidiary-ledgers',
    path: 'Moin/Put',
    kind: 'write',
    model: 'Moin',
    sourcePage: 59,
  },
  {
    operation: 'receivable-cheques',
    path: 'Cheque/PutRecievable',
    kind: 'write',
    model: 'Cheque',
    sourcePage: 59,
    note: 'The Recievable spelling is copied verbatim from the guide.',
  },
] as const satisfies readonly AccountingEndpoint[];

export function findAccountingEndpoint(
  kind: AccountingEndpointKind,
  operation: string,
): AccountingEndpoint | undefined {
  return ACCOUNTING_ENDPOINTS.find(
    (endpoint) => endpoint.kind === kind && endpoint.operation === operation,
  );
}
