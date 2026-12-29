// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type CheckedEInvoiceDto,
  E_INVOICE_FINDING_CODES,
  type EInvoiceAdjustmentDto,
  type EInvoiceCashDiscountDto,
  type EInvoiceCheckDto,
  type EInvoiceFindingCode,
  type EInvoiceFindingDto,
  type EInvoiceLineDto,
  type EInvoicePartyDto,
  type EInvoicePaymentDto,
  type EInvoiceTaxDto,
  type EInvoiceTotalsDto,
} from '@docuvate/contracts';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** OpenAPI classes for the e-invoice data (`packages/contracts/src/e-invoice.ts`). */
class EInvoicePartyResponseDto implements EInvoicePartyDto {
  @ApiProperty({ type: String, nullable: true })
  name!: string | null;

  @ApiProperty({ type: String, nullable: true })
  tradingName!: string | null;

  @ApiProperty({ type: [String] })
  street!: string[];

  @ApiProperty({ type: String, nullable: true })
  postalCode!: string | null;

  @ApiProperty({ type: String, nullable: true })
  city!: string | null;

  @ApiProperty({ type: String, nullable: true })
  country!: string | null;

  @ApiProperty({ type: String, nullable: true })
  vatId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  taxNumber!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contact!: string | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;
}

class EInvoiceLineResponseDto implements EInvoiceLineDto {
  @ApiProperty({ type: String, nullable: true })
  id!: string | null;

  @ApiProperty({ type: String, nullable: true })
  name!: string | null;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, nullable: true })
  itemNumber!: string | null;

  @ApiProperty({ type: String, nullable: true })
  quantity!: string | null;

  @ApiProperty({ type: String, nullable: true })
  unit!: string | null;

  @ApiProperty({ type: String, nullable: true })
  unitPrice!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The quantity the unit price is for, when it is not one.',
  })
  priceQuantity!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Discounts (negative) and surcharges of the line, already part of the net amount.',
  })
  adjustment!: string | null;

  @ApiProperty({ type: String, nullable: true })
  netAmount!: string | null;

  @ApiProperty({ type: String, nullable: true })
  vatRate!: string | null;
}

class EInvoiceAdjustmentResponseDto implements EInvoiceAdjustmentDto {
  @ApiProperty()
  charge!: boolean;

  @ApiProperty()
  amount!: string;

  @ApiProperty({ type: String, nullable: true })
  reason!: string | null;
}

class EInvoiceTaxResponseDto implements EInvoiceTaxDto {
  @ApiProperty({ type: String, nullable: true })
  category!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rate!: string | null;

  @ApiProperty({ type: String, nullable: true })
  basis!: string | null;

  @ApiProperty({ type: String, nullable: true })
  amount!: string | null;

  @ApiProperty({ type: String, nullable: true })
  exemptionReason!: string | null;
}

class EInvoiceTotalsResponseDto implements EInvoiceTotalsDto {
  @ApiProperty({ type: String, nullable: true })
  linesNet!: string | null;

  @ApiProperty({ type: String, nullable: true })
  net!: string | null;

  @ApiProperty({ type: String, nullable: true })
  vat!: string | null;

  @ApiProperty({ type: String, nullable: true })
  gross!: string | null;

  @ApiProperty({ type: String, nullable: true })
  prepaid!: string | null;

  @ApiProperty({ type: String, nullable: true })
  rounding!: string | null;

  @ApiProperty({ type: String, nullable: true })
  due!: string | null;
}

class EInvoiceCashDiscountResponseDto implements EInvoiceCashDiscountDto {
  @ApiProperty()
  percent!: string;

  @ApiProperty()
  days!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Last day, counted from the invoice date.',
  })
  until!: string | null;

  @ApiProperty({ type: String, nullable: true })
  basis!: string | null;
}

class EInvoicePaymentResponseDto implements EInvoicePaymentDto {
  @ApiProperty({ type: String, nullable: true })
  means!: string | null;

  @ApiProperty({ type: String, nullable: true })
  iban!: string | null;

  @ApiProperty({ type: String, nullable: true })
  bic!: string | null;

  @ApiProperty({ type: String, nullable: true })
  accountName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  reference!: string | null;

  @ApiProperty({ type: String, nullable: true })
  mandateReference!: string | null;

  @ApiProperty({ type: String, nullable: true })
  terms!: string | null;

  @ApiProperty({ type: [EInvoiceCashDiscountResponseDto] })
  cashDiscounts!: EInvoiceCashDiscountResponseDto[];
}

class EInvoiceFindingResponseDto implements EInvoiceFindingDto {
  @ApiProperty({ enum: E_INVOICE_FINDING_CODES })
  code!: EInvoiceFindingCode;

  @ApiProperty({
    enum: ['error', 'hint'],
    description: 'error: missing or contradictory; hint: worth a look, but it can be right.',
  })
  severity!: 'error' | 'hint';

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Number of the line, or VAT rate, the finding is about.',
  })
  subject!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Amount the invoice states.' })
  stated!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Amount the other amounts of the invoice add up to.',
  })
  expected!: string | null;
}

class EInvoiceCheckResponseDto implements EInvoiceCheckDto {
  @ApiProperty({
    enum: ['structured', 'incomplete', 'outdated'],
    description:
      'structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; ' +
      'outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.',
  })
  format!: 'structured' | 'incomplete' | 'outdated';

  @ApiProperty({ type: [EInvoiceFindingResponseDto] })
  findings!: EInvoiceFindingResponseDto[];
}

export class EInvoiceResponseDto implements CheckedEInvoiceDto {
  @ApiProperty({ enum: ['cii', 'ubl'] })
  syntax!: 'cii' | 'ubl';

  @ApiProperty({
    enum: ['pdf', 'xml'],
    description: 'pdf: the XML is embedded in a PDF; xml: the file itself is the invoice.',
  })
  container!: 'pdf' | 'xml';

  @ApiProperty({ type: String, nullable: true })
  guideline!: string | null;

  @ApiProperty({ type: String, nullable: true })
  profile!: string | null;

  @ApiProperty({ type: String, nullable: true })
  typeCode!: string | null;

  @ApiProperty({ type: String, nullable: true })
  typeName!: string | null;

  @ApiProperty()
  number!: string;

  @ApiProperty({ type: String, nullable: true })
  issueDate!: string | null;

  @ApiProperty({ type: String, nullable: true })
  dueDate!: string | null;

  @ApiProperty({ type: String, nullable: true })
  deliveryDate!: string | null;

  @ApiProperty({ type: String, nullable: true })
  periodStart!: string | null;

  @ApiProperty({ type: String, nullable: true })
  periodEnd!: string | null;

  @ApiProperty({ type: String, nullable: true })
  currency!: string | null;

  @ApiProperty({ type: String, nullable: true })
  buyerReference!: string | null;

  @ApiProperty({ type: String, nullable: true })
  orderReference!: string | null;

  @ApiProperty({ type: String, nullable: true })
  contractReference!: string | null;

  @ApiProperty({ type: String, nullable: true })
  projectReference!: string | null;

  @ApiProperty({ type: [String] })
  precedingInvoices!: string[];

  @ApiProperty({ type: [String] })
  notes!: string[];

  @ApiProperty({ type: EInvoicePartyResponseDto })
  seller!: EInvoicePartyResponseDto;

  @ApiProperty({ type: EInvoicePartyResponseDto })
  buyer!: EInvoicePartyResponseDto;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'VAT id of the representative of a foreign seller.',
  })
  taxRepresentativeVatId?: string | null;

  @ApiProperty({ type: String, nullable: true })
  payee!: string | null;

  @ApiProperty({ type: EInvoicePaymentResponseDto })
  payment!: EInvoicePaymentResponseDto;

  @ApiProperty({ type: [EInvoiceLineResponseDto] })
  lines!: EInvoiceLineResponseDto[];

  @ApiProperty({ type: [EInvoiceAdjustmentResponseDto] })
  adjustments!: EInvoiceAdjustmentResponseDto[];

  @ApiProperty({ type: [EInvoiceTaxResponseDto] })
  taxes!: EInvoiceTaxResponseDto[];

  @ApiProperty({ type: EInvoiceTotalsResponseDto })
  totals!: EInvoiceTotalsResponseDto;

  @ApiProperty({ type: [String], description: 'Names of files embedded in the XML.' })
  attachments!: string[];

  @ApiProperty({
    type: EInvoiceCheckResponseDto,
    description: 'Required details and sums; not the full rule set of EN 16931.',
  })
  check!: EInvoiceCheckResponseDto;
}
