//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:docuvate/src/generated/src/model/e_invoice_finding_response_dto.dart';
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'e_invoice_check_response_dto.g.dart';

/// EInvoiceCheckResponseDto
///
/// Properties:
/// * [format] - structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.
/// * [findings] 
@BuiltValue()
abstract class EInvoiceCheckResponseDto implements Built<EInvoiceCheckResponseDto, EInvoiceCheckResponseDtoBuilder> {
  /// structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.
  @BuiltValueField(wireName: r'format')
  EInvoiceCheckResponseDtoFormatEnum get format;
  // enum formatEnum {  structured,  incomplete,  outdated,  };

  @BuiltValueField(wireName: r'findings')
  BuiltList<EInvoiceFindingResponseDto> get findings;

  EInvoiceCheckResponseDto._();

  factory EInvoiceCheckResponseDto([void updates(EInvoiceCheckResponseDtoBuilder b)]) = _$EInvoiceCheckResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(EInvoiceCheckResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<EInvoiceCheckResponseDto> get serializer => _$EInvoiceCheckResponseDtoSerializer();
}

class _$EInvoiceCheckResponseDtoSerializer implements PrimitiveSerializer<EInvoiceCheckResponseDto> {
  @override
  final Iterable<Type> types = const [EInvoiceCheckResponseDto, _$EInvoiceCheckResponseDto];

  @override
  final String wireName = r'EInvoiceCheckResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    EInvoiceCheckResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'format';
    yield serializers.serialize(
      object.format,
      specifiedType: const FullType(EInvoiceCheckResponseDtoFormatEnum),
    );
    yield r'findings';
    yield serializers.serialize(
      object.findings,
      specifiedType: const FullType(BuiltList, [FullType(EInvoiceFindingResponseDto)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    EInvoiceCheckResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required EInvoiceCheckResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'format':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(EInvoiceCheckResponseDtoFormatEnum),
          ) as EInvoiceCheckResponseDtoFormatEnum;
          result.format = valueDes;
          break;
        case r'findings':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(EInvoiceFindingResponseDto)]),
          ) as BuiltList<EInvoiceFindingResponseDto>;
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
  EInvoiceCheckResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = EInvoiceCheckResponseDtoBuilder();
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

class EInvoiceCheckResponseDtoFormatEnum extends EnumClass {

  /// structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.
  @BuiltValueEnumConst(wireName: r'structured')
  static const EInvoiceCheckResponseDtoFormatEnum structured = _$eInvoiceCheckResponseDtoFormatEnum_structured;
  /// structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.
  @BuiltValueEnumConst(wireName: r'incomplete')
  static const EInvoiceCheckResponseDtoFormatEnum incomplete = _$eInvoiceCheckResponseDtoFormatEnum_incomplete;
  /// structured: has the data of a full invoice; incomplete: MINIMUM and BASIC WL have no lines; outdated: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.
  @BuiltValueEnumConst(wireName: r'outdated')
  static const EInvoiceCheckResponseDtoFormatEnum outdated = _$eInvoiceCheckResponseDtoFormatEnum_outdated;

  static Serializer<EInvoiceCheckResponseDtoFormatEnum> get serializer => _$eInvoiceCheckResponseDtoFormatEnumSerializer;

  const EInvoiceCheckResponseDtoFormatEnum._(String name): super(name);

  static BuiltSet<EInvoiceCheckResponseDtoFormatEnum> get values => _$eInvoiceCheckResponseDtoFormatEnumValues;
  static EInvoiceCheckResponseDtoFormatEnum valueOf(String name) => _$eInvoiceCheckResponseDtoFormatEnumValueOf(name);
}

