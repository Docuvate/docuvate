//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'save_mail_o_auth_app_request_dto.g.dart';

/// SaveMailOAuthAppRequestDto
///
/// Properties:
/// * [clientId] 
/// * [clientSecret] 
@BuiltValue()
abstract class SaveMailOAuthAppRequestDto implements Built<SaveMailOAuthAppRequestDto, SaveMailOAuthAppRequestDtoBuilder> {
  @BuiltValueField(wireName: r'clientId')
  String get clientId;

  @BuiltValueField(wireName: r'clientSecret')
  String get clientSecret;

  SaveMailOAuthAppRequestDto._();

  factory SaveMailOAuthAppRequestDto([void updates(SaveMailOAuthAppRequestDtoBuilder b)]) = _$SaveMailOAuthAppRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SaveMailOAuthAppRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SaveMailOAuthAppRequestDto> get serializer => _$SaveMailOAuthAppRequestDtoSerializer();
}

class _$SaveMailOAuthAppRequestDtoSerializer implements PrimitiveSerializer<SaveMailOAuthAppRequestDto> {
  @override
  final Iterable<Type> types = const [SaveMailOAuthAppRequestDto, _$SaveMailOAuthAppRequestDto];

  @override
  final String wireName = r'SaveMailOAuthAppRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SaveMailOAuthAppRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'clientId';
    yield serializers.serialize(
      object.clientId,
      specifiedType: const FullType(String),
    );
    yield r'clientSecret';
    yield serializers.serialize(
      object.clientSecret,
      specifiedType: const FullType(String),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SaveMailOAuthAppRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SaveMailOAuthAppRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'clientId':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.clientId = valueDes;
          break;
        case r'clientSecret':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.clientSecret = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SaveMailOAuthAppRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SaveMailOAuthAppRequestDtoBuilder();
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

