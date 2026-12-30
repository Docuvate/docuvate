//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_rule_finding_response_dto.g.dart';

/// EInvoiceRuleFindingResponseDto
///
/// Properties:
/// * [rule] - Rule id, or XSD for the XML schema.
/// * [severity] 
/// * [message] - Wording of the publisher of the rule.
/// * [location] 
@BuiltValue()
abstract class EInvoiceRuleFindingResponseDto implements Built<EInvoiceRuleFindingResponseDto, EInvoiceRuleFindingResponseDtoBuilder> {
  /// Rule id, or XSD for the XML schema.
  @BuiltValueField(wireName: r'rule')
  String get rule;

  @BuiltValueField(wireName: r'severity')
  EInvoiceRuleFindingResponseDtoSeverityEnum get severity;
  // enum severityEnum {  error,  warning,  };

  /// Wording of the publisher of the rule.
  @BuiltValueField(wireName: r'message')
  String get message;

  @BuiltValueField(wireName: r'location')
  String get location;

  EInvoiceRuleFindingResponseDto._();

  factory EInvoiceRuleFindingResponseDto([void updates(EInvoiceRuleFindingResponseDtoBuilder b)]) = _$EInvoiceRuleFindingResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceRuleFindingResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceRuleFindingResponseDto> get serializer => _$EInvoiceRuleFindingResponseDtoSerializer();
}

class _$EInvoiceRuleFindingResponseDtoSerializer implements PrimitiveSerializer<EInvoiceRuleFindingResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceRuleFindingResponseDto, _$EInvoiceRuleFindingResponseDto];

  @override
  final String wireName = r'EInvoiceRuleFindingResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceRuleFindingResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'rule';
    yield serializers.serialize(
      object.rule,
      specifiedType: const FullType(String),
    );
    yield r'severity';
    yield serializers.serialize(
      object.severity,
      specifiedType: const FullType(EInvoiceRuleFindingResponseDtoSeverityEnum),
    );
    yield r'message';
    yield serializers.serialize(
      object.message,
      specifiedType: const FullType(String),
    );
    yield r'location';
    yield serializers.serialize(
      object.location,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceRuleFindingResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceRuleFindingResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'rule':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.rule = valueDes;
          break;
        case r'severity':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceRuleFindingResponseDtoSeverityEnum),
          ) as EInvoiceRuleFindingResponseDtoSeverityEnum;
          result.severity = valueDes;
          break;
        case r'message':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.message = valueDes;
          break;
        case r'location':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.location = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceRuleFindingResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceRuleFindingResponseDtoBuilder();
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

class EInvoiceRuleFindingResponseDtoSeverityEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'error')
  static const EInvoiceRuleFindingResponseDtoSeverityEnum error = _$eInvoiceRuleFindingResponseDtoSeverityEnum_error;
  @BuiltValueEnumConst(wireName: r'warning')
  static const EInvoiceRuleFindingResponseDtoSeverityEnum warning = _$eInvoiceRuleFindingResponseDtoSeverityEnum_warning;

  static Serializer<EInvoiceRuleFindingResponseDtoSeverityEnum> get serializer => _$eInvoiceRuleFindingResponseDtoSeverityEnumSerializer;

  const EInvoiceRuleFindingResponseDtoSeverityEnum._(String name): super(name);

  static BuiltSet<EInvoiceRuleFindingResponseDtoSeverityEnum> get values => _$eInvoiceRuleFindingResponseDtoSeverityEnumValues;
  static EInvoiceRuleFindingResponseDtoSeverityEnum valueOf(String name) => _$eInvoiceRuleFindingResponseDtoSeverityEnumValueOf(name);
}

