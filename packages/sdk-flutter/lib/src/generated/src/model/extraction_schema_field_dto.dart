//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'extraction_schema_field_dto.g.dart';

/// ExtractionSchemaFieldDto
///
/// Properties:
/// * [key] 
/// * [label] 
/// * [fieldType] 
/// * [required_] 
/// * [description] 
/// * [positiveExamples] 
/// * [negativeExamples] 
/// * [showInFilter] 
/// * [role] 
@BuiltValue()
abstract class ExtractionSchemaFieldDto implements Built<ExtractionSchemaFieldDto, ExtractionSchemaFieldDtoBuilder> {
  @BuiltValueField(wireName: r'key')
  String get key;

  @BuiltValueField(wireName: r'label')
  String get label;

  @BuiltValueField(wireName: r'fieldType')
  ExtractionSchemaFieldDtoFieldTypeEnum get fieldType;
  // enum fieldTypeEnum {  text,  date,  number,  currency,  };

  @BuiltValueField(wireName: r'required')
  bool get required_;

  @BuiltValueField(wireName: r'description')
  String get description;

  @BuiltValueField(wireName: r'positiveExamples')
  BuiltList<String> get positiveExamples;

  @BuiltValueField(wireName: r'negativeExamples')
  BuiltList<String> get negativeExamples;

  @BuiltValueField(wireName: r'showInFilter')
  bool get showInFilter;

  @BuiltValueField(wireName: r'role')
  ExtractionSchemaFieldDtoRoleEnum? get role;
  // enum roleEnum {  due,  deadline,  notice_deadline,  term_end,  valid_until,  appointment,  payable,  receivable,  reference,  ,  };

  ExtractionSchemaFieldDto._();

  factory ExtractionSchemaFieldDto([void updates(ExtractionSchemaFieldDtoBuilder b)]) = _$ExtractionSchemaFieldDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ExtractionSchemaFieldDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ExtractionSchemaFieldDto> get serializer => _$ExtractionSchemaFieldDtoSerializer();
}

class _$ExtractionSchemaFieldDtoSerializer implements PrimitiveSerializer<ExtractionSchemaFieldDto> {
  @override
  final Iterable<Type> types = const [ExtractionSchemaFieldDto, _$ExtractionSchemaFieldDto];

  @override
  final String wireName = r'ExtractionSchemaFieldDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ExtractionSchemaFieldDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'key';
    yield serializers.serialize(
      object.key,
      specifiedType: const FullType(String),
    );
    yield r'label';
    yield serializers.serialize(
      object.label,
      specifiedType: const FullType(String),
    );
    yield r'fieldType';
    yield serializers.serialize(
      object.fieldType,
      specifiedType: const FullType(ExtractionSchemaFieldDtoFieldTypeEnum),
    );
    yield r'required';
    yield serializers.serialize(
      object.required_,
      specifiedType: const FullType(bool),
    );
    yield r'description';
    yield serializers.serialize(
      object.description,
      specifiedType: const FullType(String),
    );
    yield r'positiveExamples';
    yield serializers.serialize(
      object.positiveExamples,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'negativeExamples';
    yield serializers.serialize(
      object.negativeExamples,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'showInFilter';
    yield serializers.serialize(
      object.showInFilter,
      specifiedType: const FullType(bool),
    );
    if (object.role != null) {
      yield r'role';
      yield serializers.serialize(
        object.role,
        specifiedType: const FullType.nullable(ExtractionSchemaFieldDtoRoleEnum),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    ExtractionSchemaFieldDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ExtractionSchemaFieldDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'key':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.key = valueDes;
          break;
        case r'label':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.label = valueDes;
          break;
        case r'fieldType':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(ExtractionSchemaFieldDtoFieldTypeEnum),
          ) as ExtractionSchemaFieldDtoFieldTypeEnum;
          result.fieldType = valueDes;
          break;
        case r'required':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.required_ = valueDes;
          break;
        case r'description':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.description = valueDes;
          break;
        case r'positiveExamples':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.positiveExamples.replace(valueDes);
          break;
        case r'negativeExamples':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.negativeExamples.replace(valueDes);
          break;
        case r'showInFilter':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.showInFilter = valueDes;
          break;
        case r'role':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType.nullable(ExtractionSchemaFieldDtoRoleEnum),
          ) as ExtractionSchemaFieldDtoRoleEnum?;
          if (valueDes == null) continue;
          result.role = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ExtractionSchemaFieldDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ExtractionSchemaFieldDtoBuilder();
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

class ExtractionSchemaFieldDtoFieldTypeEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'text')
  static const ExtractionSchemaFieldDtoFieldTypeEnum text = _$extractionSchemaFieldDtoFieldTypeEnum_text;
  @BuiltValueEnumConst(wireName: r'date')
  static const ExtractionSchemaFieldDtoFieldTypeEnum date = _$extractionSchemaFieldDtoFieldTypeEnum_date;
  @BuiltValueEnumConst(wireName: r'number')
  static const ExtractionSchemaFieldDtoFieldTypeEnum number = _$extractionSchemaFieldDtoFieldTypeEnum_number;
  @BuiltValueEnumConst(wireName: r'currency')
  static const ExtractionSchemaFieldDtoFieldTypeEnum currency = _$extractionSchemaFieldDtoFieldTypeEnum_currency;

  static Serializer<ExtractionSchemaFieldDtoFieldTypeEnum> get serializer => _$extractionSchemaFieldDtoFieldTypeEnumSerializer;

  const ExtractionSchemaFieldDtoFieldTypeEnum._(String name): super(name);

  static BuiltSet<ExtractionSchemaFieldDtoFieldTypeEnum> get values => _$extractionSchemaFieldDtoFieldTypeEnumValues;
  static ExtractionSchemaFieldDtoFieldTypeEnum valueOf(String name) => _$extractionSchemaFieldDtoFieldTypeEnumValueOf(name);
}

class ExtractionSchemaFieldDtoRoleEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'due')
  static const ExtractionSchemaFieldDtoRoleEnum due = _$extractionSchemaFieldDtoRoleEnum_due;
  @BuiltValueEnumConst(wireName: r'deadline')
  static const ExtractionSchemaFieldDtoRoleEnum deadline = _$extractionSchemaFieldDtoRoleEnum_deadline;
  @BuiltValueEnumConst(wireName: r'notice_deadline')
  static const ExtractionSchemaFieldDtoRoleEnum noticeDeadline = _$extractionSchemaFieldDtoRoleEnum_noticeDeadline;
  @BuiltValueEnumConst(wireName: r'term_end')
  static const ExtractionSchemaFieldDtoRoleEnum termEnd = _$extractionSchemaFieldDtoRoleEnum_termEnd;
  @BuiltValueEnumConst(wireName: r'valid_until')
  static const ExtractionSchemaFieldDtoRoleEnum validUntil = _$extractionSchemaFieldDtoRoleEnum_validUntil;
  @BuiltValueEnumConst(wireName: r'appointment')
  static const ExtractionSchemaFieldDtoRoleEnum appointment = _$extractionSchemaFieldDtoRoleEnum_appointment;
  @BuiltValueEnumConst(wireName: r'payable')
  static const ExtractionSchemaFieldDtoRoleEnum payable = _$extractionSchemaFieldDtoRoleEnum_payable;
  @BuiltValueEnumConst(wireName: r'receivable')
  static const ExtractionSchemaFieldDtoRoleEnum receivable = _$extractionSchemaFieldDtoRoleEnum_receivable;
  @BuiltValueEnumConst(wireName: r'reference')
  static const ExtractionSchemaFieldDtoRoleEnum reference = _$extractionSchemaFieldDtoRoleEnum_reference;

  static Serializer<ExtractionSchemaFieldDtoRoleEnum> get serializer => _$extractionSchemaFieldDtoRoleEnumSerializer;

  const ExtractionSchemaFieldDtoRoleEnum._(String name): super(name);

  static BuiltSet<ExtractionSchemaFieldDtoRoleEnum> get values => _$extractionSchemaFieldDtoRoleEnumValues;
  static ExtractionSchemaFieldDtoRoleEnum valueOf(String name) => _$extractionSchemaFieldDtoRoleEnumValueOf(name);
}

