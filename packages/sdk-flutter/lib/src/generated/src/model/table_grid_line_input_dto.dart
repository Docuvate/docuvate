//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'table_grid_line_input_dto.g.dart';

/// TableGridLineInputDto
///
/// Properties:
/// * [axis] 
/// * [pos] 
@BuiltValue()
abstract class TableGridLineInputDto implements Built<TableGridLineInputDto, TableGridLineInputDtoBuilder> {
  @BuiltValueField(wireName: r'axis')
  TableGridLineInputDtoAxisEnum get axis;
  // enum axisEnum {  row,  col,  };

  @BuiltValueField(wireName: r'pos')
  num get pos;

  TableGridLineInputDto._();

  factory TableGridLineInputDto([void updates(TableGridLineInputDtoBuilder b)]) = _$TableGridLineInputDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(TableGridLineInputDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<TableGridLineInputDto> get serializer => _$TableGridLineInputDtoSerializer();
}

class _$TableGridLineInputDtoSerializer implements PrimitiveSerializer<TableGridLineInputDto> {
  @override
  final Iterable<Type> types = const [TableGridLineInputDto, _$TableGridLineInputDto];

  @override
  final String wireName = r'TableGridLineInputDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    TableGridLineInputDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'axis';
    yield serializers.serialize(
      object.axis,
      specifiedType: const FullType(TableGridLineInputDtoAxisEnum),
    );
    yield r'pos';
    yield serializers.serialize(
      object.pos,
      specifiedType: const FullType(num),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    TableGridLineInputDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required TableGridLineInputDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'axis':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(TableGridLineInputDtoAxisEnum),
          ) as TableGridLineInputDtoAxisEnum;
          result.axis = valueDes;
          break;
        case r'pos':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(num),
          ) as num;
          result.pos = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  TableGridLineInputDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = TableGridLineInputDtoBuilder();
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

class TableGridLineInputDtoAxisEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'row')
  static const TableGridLineInputDtoAxisEnum row = _$tableGridLineInputDtoAxisEnum_row;
  @BuiltValueEnumConst(wireName: r'col')
  static const TableGridLineInputDtoAxisEnum col = _$tableGridLineInputDtoAxisEnum_col;

  static Serializer<TableGridLineInputDtoAxisEnum> get serializer => _$tableGridLineInputDtoAxisEnumSerializer;

  const TableGridLineInputDtoAxisEnum._(String name): super(name);

  static BuiltSet<TableGridLineInputDtoAxisEnum> get values => _$tableGridLineInputDtoAxisEnumValues;
  static TableGridLineInputDtoAxisEnum valueOf(String name) => _$tableGridLineInputDtoAxisEnumValueOf(name);
}

