"use client";

import { App, Button, Form, Input, Modal, Select, Switch, Table, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState } from "react";
import { LuCopy, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import AdminHooks from "@/features/Admin/hooks/admin.hooks";
import type { IProjectControl, IProjectControlPayload } from "@/features/Admin/interface/admin.interface";
import { SITE_URL } from "@/lib/site";
import { errorToast, successToast } from "@/utils/toast";
import ConfirmDelete from "../fields/ConfirmDelete";
import PageHeader from "../PageHeader";
import { SkeletonCell, skeletonColumns, skeletonRows } from "../Skeletons";

/*
 * Project control: remote on/off switches for client sites.
 * Each target site reads its public status URL on its server and shows its
 * "temporarily unavailable" page while a switch is off.
 */

type TSwitchField = "clientEnabled" | "serverEnabled";

const SWITCH_LABEL: Record<TSwitchField, string> = { clientEnabled: "website", serverEnabled: "server (API)" };

export const statusUrl = (id: string) => `${SITE_URL}/api/public/project-control/${id}`;

type TFormValues = { name: string; clientProject?: string | null; message?: string };

function ProjectControlModal({
  open,
  control,
  onClose,
}: {
  open: boolean;
  control: IProjectControl | null;
  onClose: () => void;
}) {
  const [form] = Form.useForm<TFormValues>();
  const clients = AdminHooks.useClientProjects();
  const create = AdminHooks.useCreateProjectControl();
  const update = AdminHooks.useUpdateProjectControl();
  const saving = create.isLoading || update.isLoading;

  const submit = async () => {
    const values = await form.validateFields();
    const payload: IProjectControlPayload = {
      name: values.name,
      clientProject: values.clientProject || null,
      message: values.message || "",
    };
    if (control) {
      await update.mutateAsync({ id: control._id, payload });
      successToast("Project saved");
    } else {
      await create.mutateAsync(payload);
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      title={control ? "Edit project" : "Add project"}
      okText={control ? "Save" : "Add project"}
      confirmLoading={saving}
      onOk={() => submit().catch(() => undefined)}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        initialValues={{
          name: control?.name || "",
          clientProject: control?.clientProject?._id || undefined,
          message: control?.message || "",
        }}
      >
        <Form.Item name="name" label="Project name" rules={[{ required: true, min: 2, message: "Please enter a project name" }]}>
          <Input maxLength={120} placeholder="e.g. Easy Bangla Patente" />
        </Form.Item>
        <Form.Item name="clientProject" label="Linked client project (optional)">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            loading={clients.isLoading}
            placeholder="Choose a client project"
            options={(clients.data || []).map((item) => ({ value: item._id, label: item.name }))}
          />
        </Form.Item>
        <Form.Item
          name="message"
          label="Message on the unavailable page (optional)"
          extra="Shown to visitors while the site is off, e.g. “We'll be back at 10:00 AM.”"
        >
          <Input.TextArea maxLength={300} showCount autoSize={{ minRows: 2, maxRows: 4 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default function ProjectControlManager() {
  const { modal } = App.useApp();
  const controls = AdminHooks.useProjectControls();
  const update = AdminHooks.useUpdateProjectControl();
  const remove = AdminHooks.useDeleteProjectControl();
  const [editing, setEditing] = useState<IProjectControl | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const skeleton = controls.isLoading;

  const setSwitch = async (control: IProjectControl, field: TSwitchField, value: boolean) => {
    const key = `${control._id}:${field}`;
    setPending(key);
    try {
      await update.mutateAsync({ id: control._id, payload: { [field]: value } });
      successToast(`${control.name}: ${SWITCH_LABEL[field]} turned ${value ? "on" : "off"}`);
    } finally {
      setPending(null);
    }
  };

  // Turning off takes a live site down, so it asks first; turning on doesn't
  const onToggle = (control: IProjectControl, field: TSwitchField, value: boolean) => {
    if (value) return void setSwitch(control, field, true).catch(() => undefined);
    modal.confirm({
      title: `Turn off the ${SWITCH_LABEL[field]} of ${control.name}?`,
      content:
        field === "clientEnabled"
          ? "Visitors will see the “temporarily unavailable” page within about a minute."
          : "The API will answer every request with “temporarily unavailable” (503) within about a minute. The website stays up, but its data requests will fail.",
      okText: "Turn off",
      okButtonProps: { danger: true },
      cancelText: "Cancel",
      onOk: () => setSwitch(control, field, false).catch(() => undefined),
    });
  };

  const copyUrl = async (id: string) => {
    try {
      await navigator.clipboard.writeText(statusUrl(id));
      successToast("Status URL copied");
    } catch {
      errorToast("Couldn't copy — select the URL and copy it manually");
    }
  };

  const renderSwitch = (control: IProjectControl, field: TSwitchField, value: boolean) => (
    <div className="flex items-center gap-2">
      <Switch
        checked={value}
        loading={pending === `${control._id}:${field}`}
        onChange={(checked) => onToggle(control, field, checked)}
        aria-label={`${SWITCH_LABEL[field]} of ${control.name}`}
      />
      <span className={value ? "text-sm text-stone-600" : "text-sm font-medium text-error"}>{value ? "On" : "Off"}</span>
    </div>
  );

  const columns: ColumnsType<IProjectControl> = [
    {
      title: "Project",
      key: "name",
      render: (_, control) => (
        <div className="min-w-0">
          <span className="block font-medium text-ink-950">{control.name}</span>
          {control.clientProject?.name && <span className="block text-xs text-stone-600">Client: {control.clientProject.name}</span>}
          {control.message && <span className="mt-0.5 block max-w-xs truncate text-xs text-stone-500">“{control.message}”</span>}
        </div>
      ),
    },
    { title: "Website", dataIndex: "clientEnabled", key: "clientEnabled", render: (value: boolean, control) => renderSwitch(control, "clientEnabled", value) },
    { title: "Server", dataIndex: "serverEnabled", key: "serverEnabled", render: (value: boolean, control) => renderSwitch(control, "serverEnabled", value) },
    {
      title: "Status URL",
      key: "url",
      render: (_, control) => (
        <div className="flex min-w-0 items-center gap-2">
          <code className="hidden max-w-[16rem] truncate rounded bg-paper-100 px-2 py-1 text-xs text-stone-700 lg:block">
            {statusUrl(control._id)}
          </code>
          <Button size="small" icon={<LuCopy aria-hidden />} onClick={() => copyUrl(control._id)}>
            Copy URL
          </Button>
        </div>
      ),
    },
    {
      title: "",
      key: "actions",
      align: "right",
      render: (_, control) => (
        <div className="flex justify-end gap-1">
          <Tooltip title="Edit">
            <Button
              type="text"
              icon={<LuPencil aria-hidden />}
              aria-label={`Edit ${control.name}`}
              onClick={() => {
                setEditing(control);
                setModalOpen(true);
              }}
            />
          </Tooltip>
          <ConfirmDelete
            title={`Remove ${control.name}?`}
            description="Its status URL stops working, and the site then stays on (it fails open)."
            onConfirm={() => remove.mutate(control._id)}
          >
            <Button type="text" danger icon={<LuTrash2 aria-hidden />} aria-label={`Remove ${control.name}`} />
          </ConfirmDelete>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Project control"
        description="Turn a client's website or server off and on. Each site reads its status URL and shows a “temporarily unavailable” page while it is off (changes reach the site within about a minute)."
        actions={
          <Button
            type="primary"
            icon={<LuPlus aria-hidden />}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            Add project
          </Button>
        }
      />

      <Table
        rowKey="_id"
        columns={
          skeleton
            ? skeletonColumns(columns, {
                name: SkeletonCell.lines("60%", "40%"),
                clientEnabled: SkeletonCell.line("4rem"),
                serverEnabled: SkeletonCell.line("4rem"),
                url: SkeletonCell.line("7rem"),
                actions: SkeletonCell.line("3rem"),
              })
            : columns
        }
        dataSource={skeleton ? skeletonRows<IProjectControl>(4) : controls.data || []}
        locale={{ emptyText: "No projects yet — add one to get its status URL." }}
        scroll={{ x: 720 }}
        pagination={false}
      />

      <ProjectControlModal
        key={editing?._id || "new"}
        open={modalOpen}
        control={editing}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
