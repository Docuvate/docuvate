//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:docuvate/src/generated/src/model/ml_slot_override_dto.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'create_ml_profile_request_dto.g.dart';

/// CreateMlProfileRequestDto
///
/// Properties:
/// * [preset] 
/// * [note] 
/// * [artifactId] 
/// * [overrides] 
@BuiltValue()
abstract class CreateMlProfileRequestDto implements Built<CreateMlProfileRequestDto, CreateMlProfileRequestDtoBuilder> {
  @BuiltValueField(wireName: r'preset')
  CreateMlProfileRequestDtoPresetEnum get preset;
  // enum presetEnum {  legacy,  prism,  };

  @BuiltValueField(wireName: r'note')
  String? get note;

  @BuiltValueField(wireName: r'artifactId')
  String? get artifactId;

  @BuiltValueField(wireName: r'overrides')
  BuiltList<MlSlotOverrideDto>? get overrides;

  CreateMlProfileRequestDto._();

  factory CreateMlProfileRequestDto([void updates(CreateMlProfileRequestDtoBuilder b)]) = _$CreateMlProfileRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(CreateMlProfileRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<CreateMlProfileRequestDto> get serializer => _$CreateMlProfileRequestDtoSerializer();
}

class _$CreateMlProfileRequestDtoSerializer implements PrimitiveSerializer<CreateMlProfileRequestDto> {
  @override
  final Iterable<Type> types = const [CreateMlProfileRequestDto, _$CreateMlProfileRequestDto];

  @override
  final String wireName = r'CreateMlProfileRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    CreateMlProfileRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'preset';
    yield serializers.serialize(
      object.preset,
      specifiedType: const FullType(CreateMlProfileRequestDtoPresetEnum),
    );
    if (object.note != null) {
      yield r'note';
      yield serializers.serialize(
        object.note,
        specifiedType: const FullType(String),
      );
    }
    if (object.artifactId != null) {
      yield r'artifactId';
      yield serializers.serialize(
        object.artifactId,
        specifiedType: const FullType(String),
      );
    }
    if (object.overrides != null) {
      yield r'overrides';
      yield serializers.serialize(
        object.overrides,
        specifiedType: const FullType(BuiltList, [FullType(MlSlotOverrideDto)]),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    CreateMlProfileRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required CreateMlProfileRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'preset':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(CreateMlProfileRequestDtoPresetEnum),
          ) as CreateMlProfileRequestDtoPresetEnum;
          result.preset = valueDes;
          break;
        case r'note':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.note = valueDes;
          break;
        case r'artifactId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.artifactId = valueDes;
          break;
        case r'overrides':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(MlSlotOverrideDto)]),
          ) as BuiltList<MlSlotOverrideDto>;
          result.overrides.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  CreateMlProfileRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = CreateMlProfileRequestDtoBuilder();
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

class CreateMlProfileRequestDtoPresetEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'legacy')
  static const CreateMlProfileRequestDtoPresetEnum legacy = _$createMlProfileRequestDtoPresetEnum_legacy;
  @BuiltValueEnumConst(wireName: r'prism')
  static const CreateMlProfileRequestDtoPresetEnum prism = _$createMlProfileRequestDtoPresetEnum_prism;

  static Serializer<CreateMlProfileRequestDtoPresetEnum> get serializer => _$createMlProfileRequestDtoPresetEnumSerializer;

  const CreateMlProfileRequestDtoPresetEnum._(String name): super(name);

  static BuiltSet<CreateMlProfileRequestDtoPresetEnum> get values => _$createMlProfileRequestDtoPresetEnumValues;
  static CreateMlProfileRequestDtoPresetEnum valueOf(String name) => _$createMlProfileRequestDtoPresetEnumValueOf(name);
}

