import * as React from "react";
import {
  Controller,
  FormProvider,
  useFormContext,
  type Control,
  type FieldPath,
  type FieldValues,
  type ControllerRenderProps,
  type UseFormReturn,
  type ControllerFieldState,
  type UseFormStateReturn,
} from "react-hook-form";
import { cn } from "@/lib/utils";

function Form<TFieldValues extends FieldValues>({
  children,
  ...methods
}: { children: React.ReactNode } & UseFormReturn<TFieldValues>) {
  return <FormProvider {...methods}>{children}</FormProvider>;
}

const FormFieldContext = React.createContext<{ name: string } | undefined>(
  undefined
);

function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>({
  name,
  control,
  render,
}: {
  name: TName;
  control: Control<TFieldValues>;
  render: (params: {
    field: ControllerRenderProps<TFieldValues, TName>;
    fieldState: ControllerFieldState;
    formState: UseFormStateReturn<TFieldValues>;
  }) => React.ReactElement;
}) {
  return (
    <FormFieldContext.Provider value={{ name: String(name) }}>
      <Controller name={name} control={control} render={render} />
    </FormFieldContext.Provider>
  );
}

function useFormField() {
  const ctx = React.useContext(FormFieldContext);
  const form = useFormContext();
  return { ctx, form };
}

function FormItem({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("space-y-2", className)} {...props} />;
}

function FormLabel({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("text-sm font-medium", className)} {...props} />;
}

function FormControl({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("", className)} {...props} />;
}

function FormMessage({ className, ...props }: React.ComponentProps<"p">) {
  const { ctx, form } = useFormField();
  const errors = form.formState.errors as Record<string, { message?: unknown }>;
  const message = ctx?.name ? errors[ctx.name]?.message : undefined;
  if (!message) return null;
  return (
    <p className={cn("text-destructive text-sm", className)} {...props}>
      {String(message)}
    </p>
  );
}

export { Form, FormField, FormItem, FormLabel, FormControl, FormMessage };
