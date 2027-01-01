import React, { useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import { Button } from './ui/Button';
import { FieldLabel, Input } from './ui/FormControls';

export interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    tagline: string;
    sourceRepoPath?: string;
    category?: string;
  }) => Promise<void>;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  open,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [sourceRepoPath, setSourceRepoPath] = useState('');
  const [category, setCategory] = useState('AI Tool / Local App');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        tagline: tagline.trim(),
        sourceRepoPath: sourceRepoPath.trim() || undefined,
        category: category.trim() || undefined,
      });
      setName('');
      setTagline('');
      setSourceRepoPath('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-[460px] bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-xl)] shadow-[0_24px_64px_rgba(0,0,0,0.72)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center">
              <FolderPlus className="w-3.5 h-3.5 text-[var(--accent)]" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
                新建宣传项目
              </h2>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                自动在 projects/ 下创建标准分镜工程
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <FieldLabel label="项目名称 *" hint="例如 Lumix / AI_TRPG_Game" />
            <Input
              autoFocus
              required
              placeholder="输入你要宣传的项目名称"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel label="一句话核心卖点" />
            <Input
              placeholder="例如：把本地 AI 项目变成原生桌面软件的微 OS"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel label="本机源码目录（可选）" hint="供 AI 导演读取分析" />
            <Input
              placeholder="例如：d:\workspace\lumix"
              value={sourceRepoPath}
              onChange={(e) => setSourceRepoPath(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel label="所属品类" />
            <Input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <Button variant="ghost" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              创建项目
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
