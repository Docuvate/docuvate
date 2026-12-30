//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'create_access_token_request_dto.g.dart';

/// CreateAccessTokenRequestDto
///
/// Properties:
/// * [name] 
/// * [scope] - `read`: GET routes and read-only MCP tools. `write`: may also change documents.
/// * [expiresInDays] - Days until the token stops working; omit for no expiry.
/// * [expiresAt] - Moment the token stops working, instead of `expiresInDays`.
@BuiltValue()
abstract class CreateAccessTokenRequestDto implements Built<CreateAccessTokenRequestDto, CreateAccessTokenRequestDtoBuilder> {
  @BuiltValueField(wireName: r'name')
  String get name;

  /// `read`: GET routes and read-only MCP tools. `write`: may also change documents.
  @BuiltValueField(wireName: r'scope')
  CreateAccessTokenRequestDtoScopeEnum get scope;
  // enum scopeEnum {  read,  write,  };

  /// Days until the token stops working; omit for no expiry.
  @BuiltValueField(wireName: r'expiresInDays')
  num? get expiresInDays;

  /// Moment the token stops working, instead of `expiresInDays`.
  @BuiltValueField(wireName: r'expiresAt')
  String? get expiresAt;

  CreateAccessTokenRequestDto._();

  factory CreateAccessTokenRequestDto([void updates(CreateAccessTokenRequestDtoBuilder b)]) = _$CreateAccessTokenRequestDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(CreateAccessTokenRequestDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<CreateAccessTokenRequestDto> get serializer => _$CreateAccessTokenRequestDtoSerializer();
}

class _$CreateAccessTokenRequestDtoSerializer implements PrimitiveSerializer<CreateAccessTokenRequestDto> {
  @override
  final Iterable<Type> types = const [CreateAccessTokenRequestDto, _$CreateAccessTokenRequestDto];

  @override
  final String wireName = r'CreateAccessTokenRequestDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    CreateAccessTokenRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'name';
    yield serializers.serialize(
      object.name,
      specifiedType: const FullType(String),
    );
    yield r'scope';
    yield serializers.serialize(
      object.scope,
      specifiedType: const FullType(CreateAccessTokenRequestDtoScopeEnum),
    );
    if (object.expiresInDays != null) {
      yield r'expiresInDays';
      yield serializers.serialize(
        object.expiresInDays,
        specifiedType: const FullType(num),
      );
    }
    if (object.expiresAt != null) {
      yield r'expiresAt';
      yield serializers.serialize(
        object.expiresAt,
        specifiedType: const FullType(String),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    CreateAccessTokenRequestDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required CreateAccessTokenRequestDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'name':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.name = valueDes;
          break;
        case r'scope':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(CreateAccessTokenRequestDtoScopeEnum),
          ) as CreateAccessTokenRequestDtoScopeEnum;
          result.scope = valueDes;
          break;
        case r'expiresInDays':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.expiresInDays = valueDes;
          break;
        case r'expiresAt':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.expiresAt = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  CreateAccessTokenRequestDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = CreateAccessTokenRequestDtoBuilder();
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

class CreateAccessTokenRequestDtoScopeEnum extends EnumClass {

  /// `read`: GET routes and read-only MCP tools. `write`: may also change documents.
  @BuiltValueEnumConst(wireName: r'read')
  static const CreateAccessTokenRequestDtoScopeEnum read = _$createAccessTokenRequestDtoScopeEnum_read;
  /// `read`: GET routes and read-only MCP tools. `write`: may also change documents.
  @BuiltValueEnumConst(wireName: r'write')
  static const CreateAccessTokenRequestDtoScopeEnum write = _$createAccessTokenRequestDtoScopeEnum_write;

  static Serializer<CreateAccessTokenRequestDtoScopeEnum> get serializer => _$createAccessTokenRequestDtoScopeEnumSerializer;

  const CreateAccessTokenRequestDtoScopeEnum._(String name): super(name);

  static BuiltSet<CreateAccessTokenRequestDtoScopeEnum> get values => _$createAccessTokenRequestDtoScopeEnumValues;
  static CreateAccessTokenRequestDtoScopeEnum valueOf(String name) => _$createAccessTokenRequestDtoScopeEnumValueOf(name);
}

