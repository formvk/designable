# Vue 速查

Vue 3 下的框架专属写法。共享概念、校验、联动与绑定规则见 [SKILL.md](../SKILL.md)。

对应 AI 文档：[Vue Bindings](https://formvk.github.io/core/vue.md)、[Custom Components](https://formvk.github.io/core/vue/custom-components.md)

## 完整表单

schema 与工厂放模块级，form 在组件内创建：

```ts
// schema.ts
import { createSchema, createSchemaOptions } from '@formvk/vue'

import { Input } from './components/Input'
import { Select } from './components/Select'

export const { OptionsProvider, fragment: f } = createSchemaOptions({
  components: { Input, Select },
})

export const schema = createSchema({
  name: f.Input({ title: 'Name', required: true }),
  age: f.Input<number>({ title: 'Age' }),
})
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { createForm, FormProvider, SchemaField } from '@formvk/vue'

import { OptionsProvider, schema } from './schema'

const form = createForm({ values: { name: '' } })
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <SchemaField :schema="schema" />
    </FormProvider>
  </OptionsProvider>
</template>
```

- `OptionsProvider` 在应用最外层注入一次即可，页面内多个表单、弹窗里的 `SchemaField` 共享同一份默认组件，不要重复包裹。

## scope 与数据源

schema 保持模块级；页面状态、远程选项等动态数据放到响应式 scope，用 `ExpressionScope` 注入，schema 里通过 `{{ $xxx }}` 或 reaction 的 `scope.$xxx` 读取，状态变化时字段自动更新，不需要重建 schema：

```ts
// schema.ts —— 沿用上文 createSchemaOptions 返回的 f
export const schema = createSchema({
  role: f.Select({
    title: '{{ $roleLabel }}',
    enum: '{{ $roleOptions }}',
  }),
  name: f.Input({
    title: 'Name',
    componentProps: { placeholder: '{{ $namePlaceholder }}' },
    reactions: (field, scope) => {
      field.required = scope.$roleRequired
    },
  }),
})
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { createForm, ExpressionScope, FormProvider, SchemaField } from '@formvk/vue'
import { reactive } from 'vue'

import { OptionsProvider, schema } from './schema'

const form = createForm({ values: { role: 'admin', name: '' } })
const scope = reactive({
  $roleLabel: '角色',
  $roleOptions: [
    { label: '管理员', value: 'admin' },
    { label: '访客', value: 'guest' },
  ],
  $namePlaceholder: '请输入姓名',
  $roleRequired: true,
})
</script>

<template>
  <OptionsProvider>
    <FormProvider :form="form">
      <ExpressionScope :value="scope">
        <SchemaField :schema="schema" />
      </ExpressionScope>
    </FormProvider>
  </OptionsProvider>
</template>
```

- `ExpressionScope` 必须放在 `FormProvider` 内部：`FormProvider` 会重置内层表达式作用域，外层 `ExpressionScope` 不会生效。
- 选项统一写在 `enum`（支持 `{ label, value }`），运行时落到 `field.dataSource`；控件读 `field.dataSource`，或由桥接层 `mapProps({ dataSource: 'options' })` 映射成 `options`，不要在 schema 里写 `componentProps.options`。
- 接口返回选项后直接更新 `scope.$roleOptions`，`field.dataSource` 会自动更新。
- 静态的工具函数、常量也可以放在 `createSchemaOptions({ components, scope })` 里；组件内随状态变化的数据用 `ExpressionScope` + `reactive`。

## 自定义字段控件

`useField()` 返回 `Ref`，模板自动解包；脚本里读值要写 `.value`。

```vue
<script setup lang="ts">
import type { Field } from '@formvk/core'
import { useField } from '@formvk/vue'

const fieldRef = useField<Field>()
</script>

<template>
  <input :value="fieldRef?.value ?? ''" @input="fieldRef?.onInput($event)" />
  <span v-if="fieldRef?.selfErrors?.length">{{ fieldRef.selfErrors[0] }}</span>
</template>
```

- DOM 事件直接 `field.onInput(event)`。
- Select、DatePicker 等吐原始值的控件用 `field.setValue(value)`。
- 只读展示读 `field.pattern` 或 `field.readPretty`，不要写死 `disabled`。

## 数组组件

```vue
<script setup lang="ts">
import type { ArrayField } from '@formvk/core'
import { RecursionField, useField, useFieldSchema } from '@formvk/vue'

const field = useField<ArrayField>()
const schema = useFieldSchema()
</script>

<template>
  <div v-for="(_, index) in field?.value" :key="index">
    <RecursionField :schema="schema.items" :name="index" />
    <button type="button" @click="field?.remove(index)">Remove</button>
  </div>
  <button type="button" @click="field?.push({})">Add</button>
</template>
```

## 钩子与 effects

```vue
<script setup lang="ts">
import { onFieldValueChange } from '@formvk/core'
import { useForm, useFormEffects, useFieldSchema } from '@formvk/vue'

const formRef = useForm()
const schemaRef = useFieldSchema()

useFormEffects(() => {
  onFieldValueChange('plan', (_field, form) => form.validate('seats'))
})
</script>
```

- `useForm()`、`useField()`、`useFieldSchema()` 都返回 `Ref`。
- `useFormEffects(fn)` 在组件挂载时注册、卸载时清理。

## Vue 注意事项

- 组件必须由 `SchemaField` / `RecursionField` 引用，`useField()` 才有值。
- 自定义组件需要读取 scope 时用 `useExpressionScope()`，返回 `ComputedRef`。
- 在 `<script setup>` 里创建 form 会随组件实例创建，路由切走再回来不会残留旧值。
- 数组项使用 `RecursionField` + `schema.items`，不要手动创建字段。
- 具名插槽以 slot 函数 map 传入，装饰器只接收默认插槽。
