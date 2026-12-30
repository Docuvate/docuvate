//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'activate_ml_profile_request_dto.g.dart';

/// ActivateMlProfileRequestDto
///
/// Properties:
/// * [revision] - 0 activates the built-in Legacy preset
/// * [expectedStateVersion] 
@BuiltValue()
abstract class ActivateMlProfileRequestDto implements Built<ActivateMlProfileRequestDto, ActivateMlProfileRequestDtoBuilder> {
  /// 0 activates the built-in Legacy preset
  @BuiltValueField(wireName: r'revision')
  num get revision;

  @BuiltValueField(wireName: r'expectedStateVersion')
  num get expectedStateVersion;

  ActivateMlProfileRequestDto._();

  factory ActivateMlProfileRequestDto([void updates(ActivateMlProfileRequestDtoBuilder b)]) = _$ActivateMlProfileRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ActivateMlProfileRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ActivateMlProfileRequestDto> get serializer => _$ActivateMlProfileRequestDtoSerializer();
}

class _$ActivateMlProfileRequestDtoSerializer implements PrimitiveSerializer<ActivateMlProfileRequestDto> {
  @override
  final Iterable<Type> types = const [ActivateMlProfileRequestDto, _$ActivateMlProfileRequestDto];

  @override
  final String wireName = r'ActivateMlProfileRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ActivateMlProfileRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'revision';
    yield serializers.serialize(
      object.revision,
      specifiedType: const FullType(num),
    );
    yield r'expectedStateVersion';
    yield serializers.serialize(
      object.expectedStateVersion,
      specifiedType: const FullType(num),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    ActivateMlProfileRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ActivateMlProfileRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'revision':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.revision = valueDes;
          break;
        case r'expectedStateVersion':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.expectedStateVersion = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ActivateMlProfileRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ActivateMlProfileRequestDtoBuilder();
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

