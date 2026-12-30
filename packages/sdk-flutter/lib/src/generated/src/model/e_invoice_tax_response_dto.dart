//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_tax_response_dto.g.dart';

/// EInvoiceTaxResponseDto
///
/// Properties:
/// * [category] 
/// * [rate] 
/// * [basis] 
/// * [amount] 
/// * [exemptionReason] 
@BuiltValue()
abstract class EInvoiceTaxResponseDto implements Built<EInvoiceTaxResponseDto, EInvoiceTaxResponseDtoBuilder> {
  @BuiltValueField(wireName: r'category')
  String get category;

  @BuiltValueField(wireName: r'rate')
  String get rate;

  @BuiltValueField(wireName: r'basis')
  String get basis;

  @BuiltValueField(wireName: r'amount')
  String get amount;

  @BuiltValueField(wireName: r'exemptionReason')
  String get exemptionReason;

  EInvoiceTaxResponseDto._();

  factory EInvoiceTaxResponseDto([void updates(EInvoiceTaxResponseDtoBuilder b)]) = _$EInvoiceTaxResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceTaxResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceTaxResponseDto> get serializer => _$EInvoiceTaxResponseDtoSerializer();
}

class _$EInvoiceTaxResponseDtoSerializer implements PrimitiveSerializer<EInvoiceTaxResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceTaxResponseDto, _$EInvoiceTaxResponseDto];

  @override
  final String wireName = r'EInvoiceTaxResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceTaxResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'category';
    yield serializers.serialize(
      object.category,
      specifiedType: const FullType(String),
    );
    yield r'rate';
    yield serializers.serialize(
      object.rate,
      specifiedType: const FullType(String),
    );
    yield r'basis';
    yield serializers.serialize(
      object.basis,
      specifiedType: const FullType(String),
    );
    yield r'amount';
    yield serializers.serialize(
      object.amount,
      specifiedType: const FullType(String),
    );
    yield r'exemptionReason';
    yield serializers.serialize(
      object.exemptionReason,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceTaxResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceTaxResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'category':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.category = valueDes;
          break;
        case r'rate':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.rate = valueDes;
          break;
        case r'basis':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.basis = valueDes;
          break;
        case r'amount':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.amount = valueDes;
          break;
        case r'exemptionReason':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.exemptionReason = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoiceTaxResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceTaxResponseDtoBuilder();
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

