//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'user_settings_response_dto.g.dart';

/// UserSettingsResponseDto
///
/// Properties:
/// * [preferredExtractorEngine] 
/// * [advancedFeaturesEnabled] 
/// * [useArenaWinnerAsDefault] 
/// * [arenaWinnerEngine] 
/// * [fieldExtractionConfidenceGateEnabled] 
/// * [fieldExtractionRequiredLabelIds] 
/// * [themePreference] 
/// * [locale] 
/// * [documentsView] 
/// * [labelsView] 
/// * [schemasView] 
/// * [connectorsView] 
/// * [connectorSides] 
/// * [setupSeen] 
@BuiltValue()
abstract class UserSettingsResponseDto implements Built<UserSettingsResponseDto, UserSettingsResponseDtoBuilder> {
  @BuiltValueField(wireName: r'preferredExtractorEngine')
  String get preferredExtractorEngine;

  @BuiltValueField(wireName: r'advancedFeaturesEnabled')
  bool? get advancedFeaturesEnabled;

  @BuiltValueField(wireName: r'useArenaWinnerAsDefault')
  bool get useArenaWinnerAsDefault;

  @BuiltValueField(wireName: r'arenaWinnerEngine')
  String? get arenaWinnerEngine;

  @BuiltValueField(wireName: r'fieldExtractionConfidenceGateEnabled')
  bool? get fieldExtractionConfidenceGateEnabled;

  @BuiltValueField(wireName: r'fieldExtractionRequiredLabelIds')
  BuiltList<String>? get fieldExtractionRequiredLabelIds;

  @BuiltValueField(wireName: r'themePreference')
  UserSettingsResponseDtoThemePreferenceEnum? get themePreference;
  // enum themePreferenceEnum {  light,  dark,  system,  };

  @BuiltValueField(wireName: r'locale')
  UserSettingsResponseDtoLocaleEnum? get locale;
  // enum localeEnum {  de,  en,  };

  @BuiltValueField(wireName: r'documentsView')
  UserSettingsResponseDtoDocumentsViewEnum? get documentsView;
  // enum documentsViewEnum {  list,  folders,  data,  deadlines,  };

  @BuiltValueField(wireName: r'labelsView')
  UserSettingsResponseDtoLabelsViewEnum? get labelsView;
  // enum labelsViewEnum {  cards,  list,  };

  @BuiltValueField(wireName: r'schemasView')
  UserSettingsResponseDtoSchemasViewEnum? get schemasView;
  // enum schemasViewEnum {  cards,  list,  };

  @BuiltValueField(wireName: r'connectorsView')
  UserSettingsResponseDtoConnectorsViewEnum? get connectorsView;
  // enum connectorsViewEnum {  cards,  list,  };

  @BuiltValueField(wireName: r'connectorSides')
  BuiltList<UserSettingsResponseDtoConnectorSidesEnum>? get connectorSides;
  // enum connectorSidesEnum {  source,  sink,  };

  @BuiltValueField(wireName: r'setupSeen')
  bool? get setupSeen;

  UserSettingsResponseDto._();

  factory UserSettingsResponseDto([void updates(UserSettingsResponseDtoBuilder b)]) = _$UserSettingsResponseDto;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(UserSettingsResponseDtoBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<UserSettingsResponseDto> get serializer => _$UserSettingsResponseDtoSerializer();
}

class _$UserSettingsResponseDtoSerializer implements PrimitiveSerializer<UserSettingsResponseDto> {
  @override
  final Iterable<Type> types = const [UserSettingsResponseDto, _$UserSettingsResponseDto];

  @override
  final String wireName = r'UserSettingsResponseDto';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    UserSettingsResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'preferredExtractorEngine';
    yield serializers.serialize(
      object.preferredExtractorEngine,
      specifiedType: const FullType(String),
    );
    if (object.advancedFeaturesEnabled != null) {
      yield r'advancedFeaturesEnabled';
      yield serializers.serialize(
        object.advancedFeaturesEnabled,
        specifiedType: const FullType(bool),
      );
    }
    yield r'useArenaWinnerAsDefault';
    yield serializers.serialize(
      object.useArenaWinnerAsDefault,
      specifiedType: const FullType(bool),
    );
    if (object.arenaWinnerEngine != null) {
      yield r'arenaWinnerEngine';
      yield serializers.serialize(
        object.arenaWinnerEngine,
        specifiedType: const FullType(String),
      );
    }
    if (object.fieldExtractionConfidenceGateEnabled != null) {
      yield r'fieldExtractionConfidenceGateEnabled';
      yield serializers.serialize(
        object.fieldExtractionConfidenceGateEnabled,
        specifiedType: const FullType(bool),
      );
    }
    if (object.fieldExtractionRequiredLabelIds != null) {
      yield r'fieldExtractionRequiredLabelIds';
      yield serializers.serialize(
        object.fieldExtractionRequiredLabelIds,
        specifiedType: const FullType(BuiltList, [FullType(String)]),
      );
    }
    if (object.themePreference != null) {
      yield r'themePreference';
      yield serializers.serialize(
        object.themePreference,
        specifiedType: const FullType(UserSettingsResponseDtoThemePreferenceEnum),
      );
    }
    if (object.locale != null) {
      yield r'locale';
      yield serializers.serialize(
        object.locale,
        specifiedType: const FullType(UserSettingsResponseDtoLocaleEnum),
      );
    }
    if (object.documentsView != null) {
      yield r'documentsView';
      yield serializers.serialize(
        object.documentsView,
        specifiedType: const FullType(UserSettingsResponseDtoDocumentsViewEnum),
      );
    }
    if (object.labelsView != null) {
      yield r'labelsView';
      yield serializers.serialize(
        object.labelsView,
        specifiedType: const FullType(UserSettingsResponseDtoLabelsViewEnum),
      );
    }
    if (object.schemasView != null) {
      yield r'schemasView';
      yield serializers.serialize(
        object.schemasView,
        specifiedType: const FullType(UserSettingsResponseDtoSchemasViewEnum),
      );
    }
    if (object.connectorsView != null) {
      yield r'connectorsView';
      yield serializers.serialize(
        object.connectorsView,
        specifiedType: const FullType(UserSettingsResponseDtoConnectorsViewEnum),
      );
    }
    if (object.connectorSides != null) {
      yield r'connectorSides';
      yield serializers.serialize(
        object.connectorSides,
        specifiedType: const FullType(BuiltList, [FullType(UserSettingsResponseDtoConnectorSidesEnum)]),
      );
    }
    if (object.setupSeen != null) {
      yield r'setupSeen';
      yield serializers.serialize(
        object.setupSeen,
        specifiedType: const FullType(bool),
      );
    }
  }

  @override
  Object serialize(
    Serializers serializers,
    UserSettingsResponseDto object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required UserSettingsResponseDtoBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'preferredExtractorEngine':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.preferredExtractorEngine = valueDes;
          break;
        case r'advancedFeaturesEnabled':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.advancedFeaturesEnabled = valueDes;
          break;
        case r'useArenaWinnerAsDefault':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.useArenaWinnerAsDefault = valueDes;
          break;
        case r'arenaWinnerEngine':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(String),
          ) as String;
          result.arenaWinnerEngine = valueDes;
          break;
        case r'fieldExtractionConfidenceGateEnabled':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.fieldExtractionConfidenceGateEnabled = valueDes;
          break;
        case r'fieldExtractionRequiredLabelIds':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(String)]),
          ) as BuiltList<String>;
          result.fieldExtractionRequiredLabelIds.replace(valueDes);
          break;
        case r'themePreference':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UserSettingsResponseDtoThemePreferenceEnum),
          ) as UserSettingsResponseDtoThemePreferenceEnum;
          result.themePreference = valueDes;
          break;
        case r'locale':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UserSettingsResponseDtoLocaleEnum),
          ) as UserSettingsResponseDtoLocaleEnum;
          result.locale = valueDes;
          break;
        case r'documentsView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UserSettingsResponseDtoDocumentsViewEnum),
          ) as UserSettingsResponseDtoDocumentsViewEnum;
          result.documentsView = valueDes;
          break;
        case r'labelsView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UserSettingsResponseDtoLabelsViewEnum),
          ) as UserSettingsResponseDtoLabelsViewEnum;
          result.labelsView = valueDes;
          break;
        case r'schemasView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UserSettingsResponseDtoSchemasViewEnum),
          ) as UserSettingsResponseDtoSchemasViewEnum;
          result.schemasView = valueDes;
          break;
        case r'connectorsView':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(UserSettingsResponseDtoConnectorsViewEnum),
          ) as UserSettingsResponseDtoConnectorsViewEnum;
          result.connectorsView = valueDes;
          break;
        case r'connectorSides':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(UserSettingsResponseDtoConnectorSidesEnum)]),
          ) as BuiltList<UserSettingsResponseDtoConnectorSidesEnum>;
          result.connectorSides.replace(valueDes);
          break;
        case r'setupSeen':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(bool),
          ) as bool;
          result.setupSeen = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  UserSettingsResponseDto deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = UserSettingsResponseDtoBuilder();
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

class UserSettingsResponseDtoThemePreferenceEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'light')
  static const UserSettingsResponseDtoThemePreferenceEnum light = _$userSettingsResponseDtoThemePreferenceEnum_light;
  @BuiltValueEnumConst(wireName: r'dark')
  static const UserSettingsResponseDtoThemePreferenceEnum dark = _$userSettingsResponseDtoThemePreferenceEnum_dark;
  @BuiltValueEnumConst(wireName: r'system')
  static const UserSettingsResponseDtoThemePreferenceEnum system = _$userSettingsResponseDtoThemePreferenceEnum_system;

  static Serializer<UserSettingsResponseDtoThemePreferenceEnum> get serializer => _$userSettingsResponseDtoThemePreferenceEnumSerializer;

  const UserSettingsResponseDtoThemePreferenceEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoThemePreferenceEnum> get values => _$userSettingsResponseDtoThemePreferenceEnumValues;
  static UserSettingsResponseDtoThemePreferenceEnum valueOf(String name) => _$userSettingsResponseDtoThemePreferenceEnumValueOf(name);
}

class UserSettingsResponseDtoLocaleEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'de')
  static const UserSettingsResponseDtoLocaleEnum de = _$userSettingsResponseDtoLocaleEnum_de;
  @BuiltValueEnumConst(wireName: r'en')
  static const UserSettingsResponseDtoLocaleEnum en = _$userSettingsResponseDtoLocaleEnum_en;

  static Serializer<UserSettingsResponseDtoLocaleEnum> get serializer => _$userSettingsResponseDtoLocaleEnumSerializer;

  const UserSettingsResponseDtoLocaleEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoLocaleEnum> get values => _$userSettingsResponseDtoLocaleEnumValues;
  static UserSettingsResponseDtoLocaleEnum valueOf(String name) => _$userSettingsResponseDtoLocaleEnumValueOf(name);
}

class UserSettingsResponseDtoDocumentsViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'list')
  static const UserSettingsResponseDtoDocumentsViewEnum list = _$userSettingsResponseDtoDocumentsViewEnum_list;
  @BuiltValueEnumConst(wireName: r'folders')
  static const UserSettingsResponseDtoDocumentsViewEnum folders = _$userSettingsResponseDtoDocumentsViewEnum_folders;
  @BuiltValueEnumConst(wireName: r'data')
  static const UserSettingsResponseDtoDocumentsViewEnum data = _$userSettingsResponseDtoDocumentsViewEnum_data;
  @BuiltValueEnumConst(wireName: r'deadlines')
  static const UserSettingsResponseDtoDocumentsViewEnum deadlines = _$userSettingsResponseDtoDocumentsViewEnum_deadlines;

  static Serializer<UserSettingsResponseDtoDocumentsViewEnum> get serializer => _$userSettingsResponseDtoDocumentsViewEnumSerializer;

  const UserSettingsResponseDtoDocumentsViewEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoDocumentsViewEnum> get values => _$userSettingsResponseDtoDocumentsViewEnumValues;
  static UserSettingsResponseDtoDocumentsViewEnum valueOf(String name) => _$userSettingsResponseDtoDocumentsViewEnumValueOf(name);
}

class UserSettingsResponseDtoLabelsViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cards')
  static const UserSettingsResponseDtoLabelsViewEnum cards = _$userSettingsResponseDtoLabelsViewEnum_cards;
  @BuiltValueEnumConst(wireName: r'list')
  static const UserSettingsResponseDtoLabelsViewEnum list = _$userSettingsResponseDtoLabelsViewEnum_list;

  static Serializer<UserSettingsResponseDtoLabelsViewEnum> get serializer => _$userSettingsResponseDtoLabelsViewEnumSerializer;

  const UserSettingsResponseDtoLabelsViewEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoLabelsViewEnum> get values => _$userSettingsResponseDtoLabelsViewEnumValues;
  static UserSettingsResponseDtoLabelsViewEnum valueOf(String name) => _$userSettingsResponseDtoLabelsViewEnumValueOf(name);
}

class UserSettingsResponseDtoSchemasViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cards')
  static const UserSettingsResponseDtoSchemasViewEnum cards = _$userSettingsResponseDtoSchemasViewEnum_cards;
  @BuiltValueEnumConst(wireName: r'list')
  static const UserSettingsResponseDtoSchemasViewEnum list = _$userSettingsResponseDtoSchemasViewEnum_list;

  static Serializer<UserSettingsResponseDtoSchemasViewEnum> get serializer => _$userSettingsResponseDtoSchemasViewEnumSerializer;

  const UserSettingsResponseDtoSchemasViewEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoSchemasViewEnum> get values => _$userSettingsResponseDtoSchemasViewEnumValues;
  static UserSettingsResponseDtoSchemasViewEnum valueOf(String name) => _$userSettingsResponseDtoSchemasViewEnumValueOf(name);
}

class UserSettingsResponseDtoConnectorsViewEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'cards')
  static const UserSettingsResponseDtoConnectorsViewEnum cards = _$userSettingsResponseDtoConnectorsViewEnum_cards;
  @BuiltValueEnumConst(wireName: r'list')
  static const UserSettingsResponseDtoConnectorsViewEnum list = _$userSettingsResponseDtoConnectorsViewEnum_list;

  static Serializer<UserSettingsResponseDtoConnectorsViewEnum> get serializer => _$userSettingsResponseDtoConnectorsViewEnumSerializer;

  const UserSettingsResponseDtoConnectorsViewEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoConnectorsViewEnum> get values => _$userSettingsResponseDtoConnectorsViewEnumValues;
  static UserSettingsResponseDtoConnectorsViewEnum valueOf(String name) => _$userSettingsResponseDtoConnectorsViewEnumValueOf(name);
}

class UserSettingsResponseDtoConnectorSidesEnum extends EnumClass {

  @BuiltValueEnumConst(wireName: r'source')
  static const UserSettingsResponseDtoConnectorSidesEnum source_ = _$userSettingsResponseDtoConnectorSidesEnum_source_;
  @BuiltValueEnumConst(wireName: r'sink')
  static const UserSettingsResponseDtoConnectorSidesEnum sink = _$userSettingsResponseDtoConnectorSidesEnum_sink;

  static Serializer<UserSettingsResponseDtoConnectorSidesEnum> get serializer => _$userSettingsResponseDtoConnectorSidesEnumSerializer;

  const UserSettingsResponseDtoConnectorSidesEnum._(String name): super(name);

  static BuiltSet<UserSettingsResponseDtoConnectorSidesEnum> get values => _$userSettingsResponseDtoConnectorSidesEnumValues;
  static UserSettingsResponseDtoConnectorSidesEnum valueOf(String name) => _$userSettingsResponseDtoConnectorSidesEnumValueOf(name);
}

