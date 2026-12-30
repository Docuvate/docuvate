//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'schema_catalog_origin_dto.g.dart';

/// SchemaCatalogOriginDto
///
/// Properties:
/// * [id] 
/// * [version] 
@BuiltValue()
abstract class SchemaCatalogOriginDto implements Built<SchemaCatalogOriginDto, SchemaCatalogOriginDtoBuilder> {
  @BuiltValueField(wireName: r'id')
  String get id;

  @BuiltValueField(wireName: r'version')
  num get version;

  SchemaCatalogOriginDto._();

  factory SchemaCatalogOriginDto([void updates(SchemaCatalogOriginDtoBuilder b)]) = _$SchemaCatalogOriginDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(SchemaCatalogOriginDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<SchemaCatalogOriginDto> get serializer => _$SchemaCatalogOriginDtoSerializer();
}

class _$SchemaCatalogOriginDtoSerializer implements PrimitiveSerializer<SchemaCatalogOriginDto> {
  @override
  final Iterable<Type> types = const [SchemaCatalogOriginDto, _$SchemaCatalogOriginDto];

  @override
  final String wireName = r'SchemaCatalogOriginDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    SchemaCatalogOriginDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'id';
    yield serializers.serialize(
      object.id,
      specifiedType: const FullType(String),
    );
    yield r'version';
    yield serializers.serialize(
      object.version,
      specifiedType: const FullType(num),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    SchemaCatalogOriginDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required SchemaCatalogOriginDtoBuilder result,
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
        case r'version':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.version = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  SchemaCatalogOriginDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = SchemaCatalogOriginDtoBuilder();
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

