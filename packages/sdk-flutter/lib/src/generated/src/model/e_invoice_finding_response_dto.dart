//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_finding_response_dto.g.dart';

/// EInvoiceFindingResponseDto
///
/// Properties:
/// * [code] 
/// * [severity] - error: missing or contradictory; hint: worth a look, but it can be right.
/// * [subject] - Number of the line, or VAT rate, the finding is about.
/// * [stated] - Amount the invoice states.
/// * [expected] - Amount the other amounts of the invoice add up to.
@BuiltValue()
abstract class EInvoiceFindingResponseDto implements Built<EInvoiceFindingResponseDto, EInvoiceFindingResponseDtoBuilder> {
  @BuiltValueField(wireName: r'code')
  EInvoiceFindingResponseDtoCodeEnum get code;
  // enum codeEnum {  missingSellerName,  missingSellerAddress,  missingSellerTaxId,  missingBuyerName,  missingBuyerAddress,  missingVatIds,  missingIssueDate,  missingLines,  missingLineName,  missingTaxes,  missingTaxRate,  missingExemptionReason,  missingDeliveryDate,  lineMismatch,  linesNetMismatch,  netMismatch,  taxBasisMismatch,  taxMismatch,  vatMismatch,  grossMismatch,  dueMismatch,  invalidIban,  };

  /// error: missing or contradictory; hint: worth a look, but it can be right.
  @BuiltValueField(wireName: r'severity')
  EInvoiceFindingResponseDtoSeverityEnum get severity;
  // enum severityEnum {  error,  hint,  };

  /// Number of the line, or VAT rate, the finding is about.
  @BuiltValueField(wireName: r'subject')
  String get subject;

  /// Amount the invoice states.
  @BuiltValueField(wireName: r'stated')
  String get stated;

  /// Amount the other amounts of the invoice add up to.
  @BuiltValueField(wireName: r'expected')
  String get expected;

  EInvoiceFindingResponseDto._();

  factory EInvoiceFindingResponseDto([void updates(EInvoiceFindingResponseDtoBuilder b)]) = _$EInvoiceFindingResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceFindingResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceFindingResponseDto> get serializer => _$EInvoiceFindingResponseDtoSerializer();
}

class _$EInvoiceFindingResponseDtoSerializer implements PrimitiveSerializer<EInvoiceFindingResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceFindingResponseDto, _$EInvoiceFindingResponseDto];

  @override
  final String wireName = r'EInvoiceFindingResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceFindingResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'code';
    yield serializers.serialize(
      object.code,
      specifiedType: const FullType(EInvoiceFindingResponseDtoCodeEnum),
    );
    yield r'severity';
    yield serializers.serialize(
      object.severity,
      specifiedType: const FullType(EInvoiceFindingResponseDtoSeverityEnum),
    );
    yield r'subject';
    yield serializers.serialize(
      object.subject,
      specifiedType: const FullType(String),
    );
    yield r'stated';
    yield serializers.serialize(
      object.stated,
      specifiedType: const FullType(String),
    );
    yield r'expected';
    yield serializers.serialize(
      object.expected,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceFindingResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceFindingResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'code':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceFindingResponseDtoCodeEnum),
          ) as EInvoiceFindingResponseDtoCodeEnum;
          result.code = valueDes;
          break;
        case r'severity':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceFindingResponseDtoSeverityEnum),
          ) as EInvoiceFindingResponseDtoSeverityEnum;
          result.severity = valueDes;
          break;
        case r'subject':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.subject = valueDes;
          break;
        case r'stated':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.stated = valueDes;
          break;
        case r'expected':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.expected = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceFindingResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceFindingResponseDtoBuilder();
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

class EInvoiceFindingResponseDtoCodeEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'missingSellerName')
  static const EInvoiceFindingResponseDtoCodeEnum missingSellerName = _$eInvoiceFindingResponseDtoCodeEnum_missingSellerName;
  @BuiltValueEnumConst(wireName: r'missingSellerAddress')
  static const EInvoiceFindingResponseDtoCodeEnum missingSellerAddress = _$eInvoiceFindingResponseDtoCodeEnum_missingSellerAddress;
  @BuiltValueEnumConst(wireName: r'missingSellerTaxId')
  static const EInvoiceFindingResponseDtoCodeEnum missingSellerTaxId = _$eInvoiceFindingResponseDtoCodeEnum_missingSellerTaxId;
  @BuiltValueEnumConst(wireName: r'missingBuyerName')
  static const EInvoiceFindingResponseDtoCodeEnum missingBuyerName = _$eInvoiceFindingResponseDtoCodeEnum_missingBuyerName;
  @BuiltValueEnumConst(wireName: r'missingBuyerAddress')
  static const EInvoiceFindingResponseDtoCodeEnum missingBuyerAddress = _$eInvoiceFindingResponseDtoCodeEnum_missingBuyerAddress;
  @BuiltValueEnumConst(wireName: r'missingVatIds')
  static const EInvoiceFindingResponseDtoCodeEnum missingVatIds = _$eInvoiceFindingResponseDtoCodeEnum_missingVatIds;
  @BuiltValueEnumConst(wireName: r'missingIssueDate')
  static const EInvoiceFindingResponseDtoCodeEnum missingIssueDate = _$eInvoiceFindingResponseDtoCodeEnum_missingIssueDate;
  @BuiltValueEnumConst(wireName: r'missingLines')
  static const EInvoiceFindingResponseDtoCodeEnum missingLines = _$eInvoiceFindingResponseDtoCodeEnum_missingLines;
  @BuiltValueEnumConst(wireName: r'missingLineName')
  static const EInvoiceFindingResponseDtoCodeEnum missingLineName = _$eInvoiceFindingResponseDtoCodeEnum_missingLineName;
  @BuiltValueEnumConst(wireName: r'missingTaxes')
  static const EInvoiceFindingResponseDtoCodeEnum missingTaxes = _$eInvoiceFindingResponseDtoCodeEnum_missingTaxes;
  @BuiltValueEnumConst(wireName: r'missingTaxRate')
  static const EInvoiceFindingResponseDtoCodeEnum missingTaxRate = _$eInvoiceFindingResponseDtoCodeEnum_missingTaxRate;
  @BuiltValueEnumConst(wireName: r'missingExemptionReason')
  static const EInvoiceFindingResponseDtoCodeEnum missingExemptionReason = _$eInvoiceFindingResponseDtoCodeEnum_missingExemptionReason;
  @BuiltValueEnumConst(wireName: r'missingDeliveryDate')
  static const EInvoiceFindingResponseDtoCodeEnum missingDeliveryDate = _$eInvoiceFindingResponseDtoCodeEnum_missingDeliveryDate;
  @BuiltValueEnumConst(wireName: r'lineMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum lineMismatch = _$eInvoiceFindingResponseDtoCodeEnum_lineMismatch;
  @BuiltValueEnumConst(wireName: r'linesNetMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum linesNetMismatch = _$eInvoiceFindingResponseDtoCodeEnum_linesNetMismatch;
  @BuiltValueEnumConst(wireName: r'netMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum netMismatch = _$eInvoiceFindingResponseDtoCodeEnum_netMismatch;
  @BuiltValueEnumConst(wireName: r'taxBasisMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum taxBasisMismatch = _$eInvoiceFindingResponseDtoCodeEnum_taxBasisMismatch;
  @BuiltValueEnumConst(wireName: r'taxMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum taxMismatch = _$eInvoiceFindingResponseDtoCodeEnum_taxMismatch;
  @BuiltValueEnumConst(wireName: r'vatMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum vatMismatch = _$eInvoiceFindingResponseDtoCodeEnum_vatMismatch;
  @BuiltValueEnumConst(wireName: r'grossMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum grossMismatch = _$eInvoiceFindingResponseDtoCodeEnum_grossMismatch;
  @BuiltValueEnumConst(wireName: r'dueMismatch')
  static const EInvoiceFindingResponseDtoCodeEnum dueMismatch = _$eInvoiceFindingResponseDtoCodeEnum_dueMismatch;
  @BuiltValueEnumConst(wireName: r'invalidIban')
  static const EInvoiceFindingResponseDtoCodeEnum invalidIban = _$eInvoiceFindingResponseDtoCodeEnum_invalidIban;

  static Serializer<EInvoiceFindingResponseDtoCodeEnum> get serializer => _$eInvoiceFindingResponseDtoCodeEnumSerializer;

  const EInvoiceFindingResponseDtoCodeEnum._(String name): super(name);

  static BuiltSet<EInvoiceFindingResponseDtoCodeEnum> get values => _$eInvoiceFindingResponseDtoCodeEnumValues;
  static EInvoiceFindingResponseDtoCodeEnum valueOf(String name) => _$eInvoiceFindingResponseDtoCodeEnumValueOf(name);
}

class EInvoiceFindingResponseDtoSeverityEnum extends EnumClass {

  /// error: missing or contradictory; hint: worth a look, but it can be right.
  @BuiltValueEnumConst(wireName: r'error')
  static const EInvoiceFindingResponseDtoSeverityEnum error = _$eInvoiceFindingResponseDtoSeverityEnum_error;
  /// error: missing or contradictory; hint: worth a look, but it can be right.
  @BuiltValueEnumConst(wireName: r'hint')
  static const EInvoiceFindingResponseDtoSeverityEnum hint = _$eInvoiceFindingResponseDtoSeverityEnum_hint;

  static Serializer<EInvoiceFindingResponseDtoSeverityEnum> get serializer => _$eInvoiceFindingResponseDtoSeverityEnumSerializer;

  const EInvoiceFindingResponseDtoSeverityEnum._(String name): super(name);

  static BuiltSet<EInvoiceFindingResponseDtoSeverityEnum> get values => _$eInvoiceFindingResponseDtoSeverityEnumValues;
  static EInvoiceFindingResponseDtoSeverityEnum valueOf(String name) => _$eInvoiceFindingResponseDtoSeverityEnumValueOf(name);
}

