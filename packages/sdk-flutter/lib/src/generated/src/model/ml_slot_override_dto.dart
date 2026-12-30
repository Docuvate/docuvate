//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'ml_slot_override_dto.g.dart';

/// MlSlotOverrideDto
///
/// Properties:
/// * [slotId] 
/// * [implementationId] 
/// * [artifactId] 
@BuiltValue()
abstract class MlSlotOverrideDto implements Built<MlSlotOverrideDto, MlSlotOverrideDtoBuilder> {
  @BuiltValueField(wireName: r'slotId')
  String get slotId;

  @BuiltValueField(wireName: r'implementationId')
  String get implementationId;

  @BuiltValueField(wireName: r'artifactId')
  String? get artifactId;

  MlSlotOverrideDto._();

  factory MlSlotOverrideDto([void updates(MlSlotOverrideDtoBuilder b)]) = _$MlSlotOverrideDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(MlSlotOverrideDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<MlSlotOverrideDto> get serializer => _$MlSlotOverrideDtoSerializer();
}

class _$MlSlotOverrideDtoSerializer implements PrimitiveSerializer<MlSlotOverrideDto> {
  @override
  final Iterable<Type> types = const [MlSlotOverrideDto, _$MlSlotOverrideDto];

  @override
  final String wireName = r'MlSlotOverrideDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    MlSlotOverrideDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'slotId';
    yield serializers.serialize(
      object.slotId,
      specifiedType: const FullType(String),
    );
    yield r'implementationId';
    yield serializers.serialize(
      object.implementationId,
      specifiedType: const FullType(String),
    );
    if (object.artifactId != null) {
      yield r'artifactId';
      yield serializers.serialize(
        object.artifactId,
        specifiedType: const FullType(String),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    MlSlotOverrideDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required MlSlotOverrideDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'slotId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.slotId = valueDes;
          break;
        case r'implementationId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.implementationId = valueDes;
          break;
        case r'artifactId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.artifactId = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  MlSlotOverrideDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = MlSlotOverrideDtoBuilder();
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

