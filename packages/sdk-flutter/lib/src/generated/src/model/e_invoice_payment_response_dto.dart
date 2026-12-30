//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/e_invoice_cash_discount_response_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_payment_response_dto.g.dart';

/// EInvoicePaymentResponseDto
///
/// Properties:
/// * [means] 
/// * [iban] 
/// * [bic] 
/// * [accountName] 
/// * [reference] 
/// * [mandateReference] 
/// * [terms] 
/// * [cashDiscounts] 
@BuiltValue()
abstract class EInvoicePaymentResponseDto implements Built<EInvoicePaymentResponseDto, EInvoicePaymentResponseDtoBuilder> {
  @BuiltValueField(wireName: r'means')
  String get means;

  @BuiltValueField(wireName: r'iban')
  String get iban;

  @BuiltValueField(wireName: r'bic')
  String get bic;

  @BuiltValueField(wireName: r'accountName')
  String get accountName;

  @BuiltValueField(wireName: r'reference')
  String get reference;

  @BuiltValueField(wireName: r'mandateReference')
  String get mandateReference;

  @BuiltValueField(wireName: r'terms')
  String get terms;

  @BuiltValueField(wireName: r'cashDiscounts')
  BuiltList<EInvoiceCashDiscountResponseDto> get cashDiscounts;

  EInvoicePaymentResponseDto._();

  factory EInvoicePaymentResponseDto([void updates(EInvoicePaymentResponseDtoBuilder b)]) = _$EInvoicePaymentResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoicePaymentResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoicePaymentResponseDto> get serializer => _$EInvoicePaymentResponseDtoSerializer();
}

class _$EInvoicePaymentResponseDtoSerializer implements PrimitiveSerializer<EInvoicePaymentResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoicePaymentResponseDto, _$EInvoicePaymentResponseDto];

  @override
  final String wireName = r'EInvoicePaymentResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoicePaymentResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'means';
    yield serializers.serialize(
      object.means,
      specifiedType: const FullType(String),
    );
    yield r'iban';
    yield serializers.serialize(
      object.iban,
      specifiedType: const FullType(String),
    );
    yield r'bic';
    yield serializers.serialize(
      object.bic,
      specifiedType: const FullType(String),
    );
    yield r'accountName';
    yield serializers.serialize(
      object.accountName,
      specifiedType: const FullType(String),
    );
    yield r'reference';
    yield serializers.serialize(
      object.reference,
      specifiedType: const FullType(String),
    );
    yield r'mandateReference';
    yield serializers.serialize(
      object.mandateReference,
      specifiedType: const FullType(String),
    );
    yield r'terms';
    yield serializers.serialize(
      object.terms,
      specifiedType: const FullType(String),
    );
    yield r'cashDiscounts';
    yield serializers.serialize(
      object.cashDiscounts,
      specifiedType: const FullType(BuiltList, [FullType(EInvoiceCashDiscountResponseDto)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoicePaymentResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoicePaymentResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'means':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.means = valueDes;
          break;
        case r'iban':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.iban = valueDes;
          break;
        case r'bic':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.bic = valueDes;
          break;
        case r'accountName':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.accountName = valueDes;
          break;
        case r'reference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.reference = valueDes;
          break;
        case r'mandateReference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.mandateReference = valueDes;
          break;
        case r'terms':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.terms = valueDes;
          break;
        case r'cashDiscounts':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(EInvoiceCashDiscountResponseDto)]),
          ) as BuiltList<EInvoiceCashDiscountResponseDto>;
          result.cashDiscounts.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  EInvoicePaymentResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoicePaymentResponseDtoBuilder();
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

