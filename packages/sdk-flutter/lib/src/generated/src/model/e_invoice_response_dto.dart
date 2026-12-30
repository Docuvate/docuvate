//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:docuvate/src/generated/src/model/e_invoice_tax_response_dto.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_totals_response_dto.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_party_response_dto.dart';
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_validation_response_dto.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_line_response_dto.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_check_response_dto.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_adjustment_response_dto.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_payment_response_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_response_dto.g.dart';

/// EInvoiceResponseDto
///
/// Properties:
/// * [syntax] 
/// * [container] - pdf: the XML is embedded in a PDF; xml: the file itself is the invoice.
/// * [guideline] 
/// * [profile] 
/// * [typeCode] 
/// * [typeName] 
/// * [number] 
/// * [issueDate] 
/// * [dueDate] 
/// * [deliveryDate] 
/// * [periodStart] 
/// * [periodEnd] 
/// * [currency] 
/// * [buyerReference] 
/// * [orderReference] 
/// * [contractReference] 
/// * [projectReference] 
/// * [precedingInvoices] 
/// * [notes] 
/// * [seller] 
/// * [buyer] 
/// * [taxRepresentativeVatId] - VAT id of the representative of a foreign seller.
/// * [payee] 
/// * [payment] 
/// * [lines] 
/// * [adjustments] 
/// * [taxes] 
/// * [totals] 
/// * [attachments] - Names of files embedded in the XML.
/// * [validation] - Official XML schema and Schematron rules, applied when the invoice was read.
/// * [check] - Required details, sums and IBAN, checked on read; in addition to the official rules.
@BuiltValue()
abstract class EInvoiceResponseDto implements Built<EInvoiceResponseDto, EInvoiceResponseDtoBuilder> {
  @BuiltValueField(wireName: r'syntax')
  EInvoiceResponseDtoSyntaxEnum get syntax;
  // enum syntaxEnum {  cii,  ubl,  };

  /// pdf: the XML is embedded in a PDF; xml: the file itself is the invoice.
  @BuiltValueField(wireName: r'container')
  EInvoiceResponseDtoContainerEnum get container;
  // enum containerEnum {  pdf,  xml,  };

  @BuiltValueField(wireName: r'guideline')
  String get guideline;

  @BuiltValueField(wireName: r'profile')
  String get profile;

  @BuiltValueField(wireName: r'typeCode')
  String get typeCode;

  @BuiltValueField(wireName: r'typeName')
  String get typeName;

  @BuiltValueField(wireName: r'number')
  String get number;

  @BuiltValueField(wireName: r'issueDate')
  String get issueDate;

  @BuiltValueField(wireName: r'dueDate')
  String get dueDate;

  @BuiltValueField(wireName: r'deliveryDate')
  String get deliveryDate;

  @BuiltValueField(wireName: r'periodStart')
  String get periodStart;

  @BuiltValueField(wireName: r'periodEnd')
  String get periodEnd;

  @BuiltValueField(wireName: r'currency')
  String get currency;

  @BuiltValueField(wireName: r'buyerReference')
  String get buyerReference;

  @BuiltValueField(wireName: r'orderReference')
  String get orderReference;

  @BuiltValueField(wireName: r'contractReference')
  String get contractReference;

  @BuiltValueField(wireName: r'projectReference')
  String get projectReference;

  @BuiltValueField(wireName: r'precedingInvoices')
  BuiltList<String> get precedingInvoices;

  @BuiltValueField(wireName: r'notes')
  BuiltList<String> get notes;

  @BuiltValueField(wireName: r'seller')
  EInvoicePartyResponseDto get seller;

  @BuiltValueField(wireName: r'buyer')
  EInvoicePartyResponseDto get buyer;

  /// VAT id of the representative of a foreign seller.
  @BuiltValueField(wireName: r'taxRepresentativeVatId')
  String? get taxRepresentativeVatId;

  @BuiltValueField(wireName: r'payee')
  String get payee;

  @BuiltValueField(wireName: r'payment')
  EInvoicePaymentResponseDto get payment;

  @BuiltValueField(wireName: r'lines')
  BuiltList<EInvoiceLineResponseDto> get lines;

  @BuiltValueField(wireName: r'adjustments')
  BuiltList<EInvoiceAdjustmentResponseDto> get adjustments;

  @BuiltValueField(wireName: r'taxes')
  BuiltList<EInvoiceTaxResponseDto> get taxes;

  @BuiltValueField(wireName: r'totals')
  EInvoiceTotalsResponseDto get totals;

  /// Names of files embedded in the XML.
  @BuiltValueField(wireName: r'attachments')
  BuiltList<String> get attachments;

  /// Official XML schema and Schematron rules, applied when the invoice was read.
  @BuiltValueField(wireName: r'validation')
  EInvoiceValidationResponseDto? get validation;

  /// Required details, sums and IBAN, checked on read; in addition to the official rules.
  @BuiltValueField(wireName: r'check')
  EInvoiceCheckResponseDto get check;

  EInvoiceResponseDto._();

  factory EInvoiceResponseDto([void updates(EInvoiceResponseDtoBuilder b)]) = _$EInvoiceResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceResponseDto> get serializer => _$EInvoiceResponseDtoSerializer();
}

class _$EInvoiceResponseDtoSerializer implements PrimitiveSerializer<EInvoiceResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceResponseDto, _$EInvoiceResponseDto];

  @override
  final String wireName = r'EInvoiceResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'syntax';
    yield serializers.serialize(
      object.syntax,
      specifiedType: const FullType(EInvoiceResponseDtoSyntaxEnum),
    );
    yield r'container';
    yield serializers.serialize(
      object.container,
      specifiedType: const FullType(EInvoiceResponseDtoContainerEnum),
    );
    yield r'guideline';
    yield serializers.serialize(
      object.guideline,
      specifiedType: const FullType(String),
    );
    yield r'profile';
    yield serializers.serialize(
      object.profile,
      specifiedType: const FullType(String),
    );
    yield r'typeCode';
    yield serializers.serialize(
      object.typeCode,
      specifiedType: const FullType(String),
    );
    yield r'typeName';
    yield serializers.serialize(
      object.typeName,
      specifiedType: const FullType(String),
    );
    yield r'number';
    yield serializers.serialize(
      object.number,
      specifiedType: const FullType(String),
    );
    yield r'issueDate';
    yield serializers.serialize(
      object.issueDate,
      specifiedType: const FullType(String),
    );
    yield r'dueDate';
    yield serializers.serialize(
      object.dueDate,
      specifiedType: const FullType(String),
    );
    yield r'deliveryDate';
    yield serializers.serialize(
      object.deliveryDate,
      specifiedType: const FullType(String),
    );
    yield r'periodStart';
    yield serializers.serialize(
      object.periodStart,
      specifiedType: const FullType(String),
    );
    yield r'periodEnd';
    yield serializers.serialize(
      object.periodEnd,
      specifiedType: const FullType(String),
    );
    yield r'currency';
    yield serializers.serialize(
      object.currency,
      specifiedType: const FullType(String),
    );
    yield r'buyerReference';
    yield serializers.serialize(
      object.buyerReference,
      specifiedType: const FullType(String),
    );
    yield r'orderReference';
    yield serializers.serialize(
      object.orderReference,
      specifiedType: const FullType(String),
    );
    yield r'contractReference';
    yield serializers.serialize(
      object.contractReference,
      specifiedType: const FullType(String),
    );
    yield r'projectReference';
    yield serializers.serialize(
      object.projectReference,
      specifiedType: const FullType(String),
    );
    yield r'precedingInvoices';
    yield serializers.serialize(
      object.precedingInvoices,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'notes';
    yield serializers.serialize(
      object.notes,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'seller';
    yield serializers.serialize(
      object.seller,
      specifiedType: const FullType(EInvoicePartyResponseDto),
    );
    yield r'buyer';
    yield serializers.serialize(
      object.buyer,
      specifiedType: const FullType(EInvoicePartyResponseDto),
    );
    if (object.taxRepresentativeVatId != null) {
      yield r'taxRepresentativeVatId';
      yield serializers.serialize(
        object.taxRepresentativeVatId,
        specifiedType: const FullType(String),
      );
    }
    yield r'payee';
    yield serializers.serialize(
      object.payee,
      specifiedType: const FullType(String),
    );
    yield r'payment';
    yield serializers.serialize(
      object.payment,
      specifiedType: const FullType(EInvoicePaymentResponseDto),
    );
    yield r'lines';
    yield serializers.serialize(
      object.lines,
      specifiedType: const FullType(BuiltList, [FullType(EInvoiceLineResponseDto)]),
    );
    yield r'adjustments';
    yield serializers.serialize(
      object.adjustments,
      specifiedType: const FullType(BuiltList, [FullType(EInvoiceAdjustmentResponseDto)]),
    );
    yield r'taxes';
    yield serializers.serialize(
      object.taxes,
      specifiedType: const FullType(BuiltList, [FullType(EInvoiceTaxResponseDto)]),
    );
    yield r'totals';
    yield serializers.serialize(
      object.totals,
      specifiedType: const FullType(EInvoiceTotalsResponseDto),
    );
    yield r'attachments';
    yield serializers.serialize(
      object.attachments,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    if (object.validation != null) {
      yield r'validation';
      yield serializers.serialize(
        object.validation,
        specifiedType: const FullType(EInvoiceValidationResponseDto),
      );
    }
    yield r'check';
    yield serializers.serialize(
      object.check,
      specifiedType: const FullType(EInvoiceCheckResponseDto),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'syntax':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceResponseDtoSyntaxEnum),
          ) as EInvoiceResponseDtoSyntaxEnum;
          result.syntax = valueDes;
          break;
        case r'container':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceResponseDtoContainerEnum),
          ) as EInvoiceResponseDtoContainerEnum;
          result.container = valueDes;
          break;
        case r'guideline':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.guideline = valueDes;
          break;
        case r'profile':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.profile = valueDes;
          break;
        case r'typeCode':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.typeCode = valueDes;
          break;
        case r'typeName':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.typeName = valueDes;
          break;
        case r'number':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.number = valueDes;
          break;
        case r'issueDate':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.issueDate = valueDes;
          break;
        case r'dueDate':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.dueDate = valueDes;
          break;
        case r'deliveryDate':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.deliveryDate = valueDes;
          break;
        case r'periodStart':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.periodStart = valueDes;
          break;
        case r'periodEnd':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.periodEnd = valueDes;
          break;
        case r'currency':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.currency = valueDes;
          break;
        case r'buyerReference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.buyerReference = valueDes;
          break;
        case r'orderReference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.orderReference = valueDes;
          break;
        case r'contractReference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.contractReference = valueDes;
          break;
        case r'projectReference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.projectReference = valueDes;
          break;
        case r'precedingInvoices':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.precedingInvoices.replace(valueDes);
          break;
        case r'notes':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.notes.replace(valueDes);
          break;
        case r'seller':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoicePartyResponseDto),
          ) as EInvoicePartyResponseDto;
          result.seller.replace(valueDes);
          break;
        case r'buyer':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoicePartyResponseDto),
          ) as EInvoicePartyResponseDto;
          result.buyer.replace(valueDes);
          break;
        case r'taxRepresentativeVatId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.taxRepresentativeVatId = valueDes;
          break;
        case r'payee':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.payee = valueDes;
          break;
        case r'payment':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoicePaymentResponseDto),
          ) as EInvoicePaymentResponseDto;
          result.payment.replace(valueDes);
          break;
        case r'lines':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(EInvoiceLineResponseDto)]),
          ) as BuiltList<EInvoiceLineResponseDto>;
          result.lines.replace(valueDes);
          break;
        case r'adjustments':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(EInvoiceAdjustmentResponseDto)]),
          ) as BuiltList<EInvoiceAdjustmentResponseDto>;
          result.adjustments.replace(valueDes);
          break;
        case r'taxes':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(EInvoiceTaxResponseDto)]),
          ) as BuiltList<EInvoiceTaxResponseDto>;
          result.taxes.replace(valueDes);
          break;
        case r'totals':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceTotalsResponseDto),
          ) as EInvoiceTotalsResponseDto;
          result.totals.replace(valueDes);
          break;
        case r'attachments':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.attachments.replace(valueDes);
          break;
        case r'validation':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceValidationResponseDto),
          ) as EInvoiceValidationResponseDto;
          result.validation.replace(valueDes);
          break;
        case r'check':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceCheckResponseDto),
          ) as EInvoiceCheckResponseDto;
          result.check.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceResponseDtoBuilder();
    final serializedList = (serialized as Iterable<Object?>).toList();
    final unhandled = <Object?>[];
    _deserializeProperties(
      serializers,
      serialized,
      specifiedType: specifiedType,
      serializedList: serializedList,
      unhandled: unhandled,
      result: result,
    );
    return result.build();
  }
}

class EInvoiceResponseDtoSyntaxEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cii')
  static const EInvoiceResponseDtoSyntaxEnum cii = _$eInvoiceResponseDtoSyntaxEnum_cii;
  @BuiltValueEnumConst(wireName: r'ubl')
  static const EInvoiceResponseDtoSyntaxEnum ubl = _$eInvoiceResponseDtoSyntaxEnum_ubl;

  static Serializer<EInvoiceResponseDtoSyntaxEnum> get serializer => _$eInvoiceResponseDtoSyntaxEnumSerializer;

  const EInvoiceResponseDtoSyntaxEnum._(String name): super(name);

  static BuiltSet<EInvoiceResponseDtoSyntaxEnum> get values => _$eInvoiceResponseDtoSyntaxEnumValues;
  static EInvoiceResponseDtoSyntaxEnum valueOf(String name) => _$eInvoiceResponseDtoSyntaxEnumValueOf(name);
}

class EInvoiceResponseDtoContainerEnum extends EnumClass {

  /// pdf: the XML is embedded in a PDF; xml: the file itself is the invoice.
  @BuiltValueEnumConst(wireName: r'pdf')
  static const EInvoiceResponseDtoContainerEnum pdf = _$eInvoiceResponseDtoContainerEnum_pdf;
  /// pdf: the XML is embedded in a PDF; xml: the file itself is the invoice.
  @BuiltValueEnumConst(wireName: r'xml')
  static const EInvoiceResponseDtoContainerEnum xml = _$eInvoiceResponseDtoContainerEnum_xml;

  static Serializer<EInvoiceResponseDtoContainerEnum> get serializer => _$eInvoiceResponseDtoContainerEnumSerializer;

  const EInvoiceResponseDtoContainerEnum._(String name): super(name);

  static BuiltSet<EInvoiceResponseDtoContainerEnum> get values => _$eInvoiceResponseDtoContainerEnumValues;
  static EInvoiceResponseDtoContainerEnum valueOf(String name) => _$eInvoiceResponseDtoContainerEnumValueOf(name);
}

