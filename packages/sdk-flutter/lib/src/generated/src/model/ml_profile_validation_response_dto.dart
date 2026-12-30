//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'ml_profile_validation_response_dto.g.dart';

/// MlProfileValidationResponseDto
///
/// Properties:
/// * [revision] 
/// * [errors] 
/// * [releaseBlockers] 
@BuiltValue()
abstract class MlProfileValidationResponseDto implements Built<MlProfileValidationResponseDto, MlProfileValidationResponseDtoBuilder> {
  @BuiltValueField(wireName: r'revision')
  num get revision;

  @BuiltValueField(wireName: r'errors')
  BuiltList<String> get errors;

  @BuiltValueField(wireName: r'releaseBlockers')
  BuiltList<String> get releaseBlockers;

  MlProfileValidationResponseDto._();

  factory MlProfileValidationResponseDto([void updates(MlProfileValidationResponseDtoBuilder b)]) = _$MlProfileValidationResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(MlProfileValidationResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<MlProfileValidationResponseDto> get serializer => _$MlProfileValidationResponseDtoSerializer();
}

class _$MlProfileValidationResponseDtoSerializer implements PrimitiveSerializer<MlProfileValidationResponseDto> {
  @override
  final Iterable<Type> types = const [MlProfileValidationResponseDto, _$MlProfileValidationResponseDto];

  @override
  final String wireName = r'MlProfileValidationResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    MlProfileValidationResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'revision';
    yield serializers.serialize(
      object.revision,
      specifiedType: const FullType(num),
    );
    yield r'errors';
    yield serializers.serialize(
      object.errors,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
    yield r'releaseBlockers';
    yield serializers.serialize(
      object.releaseBlockers,
      specifiedType: const FullType(BuiltList, [FullType(String)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    MlProfileValidationResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required MlProfileValidationResponseDtoBuilder result,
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
        case r'errors':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.errors.replace(valueDes);
          break;
        case r'releaseBlockers':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.releaseBlockers.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  MlProfileValidationResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = MlProfileValidationResponseDtoBuilder();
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

