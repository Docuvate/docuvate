//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'setup_label_response_dto.g.dart';

/// SetupLabelResponseDto
///
/// Properties:
/// * [id] 
/// * [name] 
@BuiltValue()
abstract class SetupLabelResponseDto implements Built<SetupLabelResponseDto, SetupLabelResponseDtoBuilder> {
  @BuiltValueField(wireName: r'id')
  String get id;

  @BuiltValueField(wireName: r'name')
  String get name;

  SetupLabelResponseDto._();

  factory SetupLabelResponseDto([void updates(SetupLabelResponseDtoBuilder b)]) = _$SetupLabelResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SetupLabelResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SetupLabelResponseDto> get serializer => _$SetupLabelResponseDtoSerializer();
}

class _$SetupLabelResponseDtoSerializer implements PrimitiveSerializer<SetupLabelResponseDto> {
  @override
  final Iterable<Type> types = const [SetupLabelResponseDto, _$SetupLabelResponseDto];

  @override
  final String wireName = r'SetupLabelResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SetupLabelResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'id';
    yield serializers.serialize(
      object.id,
      specifiedType: const FullType(String),
    );
    yield r'name';
    yield serializers.serialize(
      object.name,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SetupLabelResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SetupLabelResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'id':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.id = valueDes;
          break;
        case r'name':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.name = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SetupLabelResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SetupLabelResponseDtoBuilder();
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

