//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:docuvate/src/generated/src/model/e_invoice_rule_finding_response_dto.dart';
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_validation_response_dto.g.dart';

/// EInvoiceValidationResponseDto
///
/// Properties:
/// * [status] 
/// * [reason] 
/// * [ruleSets] - Applied rule sets with their versions.
/// * [errors] 
/// * [warnings] 
/// * [findings] - The first findings only; the counts are complete.
@BuiltValue()
abstract class EInvoiceValidationResponseDto implements Built<EInvoiceValidationResponseDto, EInvoiceValidationResponseDtoBuilder> {
  @BuiltValueField(wireName: r'status')
  EInvoiceValidationResponseDtoStatusEnum get status;
  // enum statusEnum {  valid,  invalid,  notChecked,  };

  @BuiltValueField(wireName: r'reason')
  EInvoiceValidationResponseDtoReasonEnum get reason;
  // enum reasonEnum {  outdatedFormat,  unsupportedProfile,  tooLarge,  failed,  };

  /// Applied rule sets with their versions.
  @BuiltValueField(wireName: r'ruleSets')
  BuiltList<String> get ruleSets;

  @BuiltValueField(wireName: r'errors')
  num get errors;

  @BuiltValueField(wireName: r'warnings')
  num get warnings;

  /// The first findings only; the counts are complete.
  @BuiltValueField(wireName: r'findings')
  BuiltList<EInvoiceRuleFindingResponseDto> get findings;

  EInvoiceValidationResponseDto._();

  factory EInvoiceValidationResponseDto([void updates(EInvoiceValidationResponseDtoBuilder b)]) = _$EInvoiceValidationResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceValidationResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceValidationResponseDto> get serializer => _$EInvoiceValidationResponseDtoSerializer();
}

class _$EInvoiceValidationResponseDtoSerializer implements PrimitiveSerializer<EInvoiceValidationResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceValidationResponseDto, _$EInvoiceValidationResponseDto];

  @override
  final String wireName = r'EInvoiceValidationResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceValidationResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'status';
    yield serializers.serialize(
      object.status,
      specifiedType: const FullType(EInvoiceValidationResponseDtoStatusEnum),
    );
    yield r'reason';
    yield serializers.serialize(
      object.reason,
      specifiedType: const FullType(EInvoiceValidationResponseDtoReasonEnum),
    );
    yield r'ruleSets';
    yield serializers.serialize(
      object.ruleSets,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'errors';
    yield serializers.serialize(
      object.errors,
      specifiedType: const FullType(num),
    );
    yield r'warnings';
    yield serializers.serialize(
      object.warnings,
      specifiedType: const FullType(num),
    );
    yield r'findings';
    yield serializers.serialize(
      object.findings,
      specifiedType: const FullType(BuiltList, [FullType(EInvoiceRuleFindingResponseDto)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceValidationResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceValidationResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'status':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceValidationResponseDtoStatusEnum),
          ) as EInvoiceValidationResponseDtoStatusEnum;
          result.status = valueDes;
          break;
        case r'reason':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceValidationResponseDtoReasonEnum),
          ) as EInvoiceValidationResponseDtoReasonEnum;
          result.reason = valueDes;
          break;
        case r'ruleSets':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.ruleSets.replace(valueDes);
          break;
        case r'errors':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.errors = valueDes;
          break;
        case r'warnings':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.warnings = valueDes;
          break;
        case r'findings':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(EInvoiceRuleFindingResponseDto)]),
          ) as BuiltList<EInvoiceRuleFindingResponseDto>;
          result.findings.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceValidationResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceValidationResponseDtoBuilder();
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

class EInvoiceValidationResponseDtoStatusEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'valid')
  static const EInvoiceValidationResponseDtoStatusEnum valid = _$eInvoiceValidationResponseDtoStatusEnum_valid;
  @BuiltValueEnumConst(wireName: r'invalid')
  static const EInvoiceValidationResponseDtoStatusEnum invalid = _$eInvoiceValidationResponseDtoStatusEnum_invalid;
  @BuiltValueEnumConst(wireName: r'notChecked')
  static const EInvoiceValidationResponseDtoStatusEnum notChecked = _$eInvoiceValidationResponseDtoStatusEnum_notChecked;

  static Serializer<EInvoiceValidationResponseDtoStatusEnum> get serializer => _$eInvoiceValidationResponseDtoStatusEnumSerializer;

  const EInvoiceValidationResponseDtoStatusEnum._(String name): super(name);

  static BuiltSet<EInvoiceValidationResponseDtoStatusEnum> get values => _$eInvoiceValidationResponseDtoStatusEnumValues;
  static EInvoiceValidationResponseDtoStatusEnum valueOf(String name) => _$eInvoiceValidationResponseDtoStatusEnumValueOf(name);
}

class EInvoiceValidationResponseDtoReasonEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'outdatedFormat')
  static const EInvoiceValidationResponseDtoReasonEnum outdatedFormat = _$eInvoiceValidationResponseDtoReasonEnum_outdatedFormat;
  @BuiltValueEnumConst(wireName: r'unsupportedProfile')
  static const EInvoiceValidationResponseDtoReasonEnum unsupportedProfile = _$eInvoiceValidationResponseDtoReasonEnum_unsupportedProfile;
  @BuiltValueEnumConst(wireName: r'tooLarge')
  static const EInvoiceValidationResponseDtoReasonEnum tooLarge = _$eInvoiceValidationResponseDtoReasonEnum_tooLarge;
  @BuiltValueEnumConst(wireName: r'failed')
  static const EInvoiceValidationResponseDtoReasonEnum failed = _$eInvoiceValidationResponseDtoReasonEnum_failed;

  static Serializer<EInvoiceValidationResponseDtoReasonEnum> get serializer => _$eInvoiceValidationResponseDtoReasonEnumSerializer;

  const EInvoiceValidationResponseDtoReasonEnum._(String name): super(name);

  static BuiltSet<EInvoiceValidationResponseDtoReasonEnum> get values => _$eInvoiceValidationResponseDtoReasonEnumValues;
  static EInvoiceValidationResponseDtoReasonEnum valueOf(String name) => _$eInvoiceValidationResponseDtoReasonEnumValueOf(name);
}

