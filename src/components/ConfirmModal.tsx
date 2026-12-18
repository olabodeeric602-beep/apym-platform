import { X } from 'lucide-react';

type ConfirmModalProps = {
	open: boolean;
	title: string;
	message: string;
	confirmLabel?: string;
	cancelLabel?: string;
	danger?: boolean;
	onConfirm: () => void | Promise<void>;
	onCancel: () => void;
};

export default function ConfirmModal({
	open,
	title,
	message,
	confirmLabel = 'Confirm',
	cancelLabel = 'Cancel',
	danger = false,
	onConfirm,
	onCancel,
}: ConfirmModalProps) {
	if (!open) return null;

	return (
		<div className='confirm-modal-backdrop' role='presentation'>
			<div
				className='confirm-modal'
				role='dialog'
				aria-modal='true'
				aria-labelledby='confirm-modal-title'
				aria-describedby='confirm-modal-message'
			>
				<button
					type='button'
					className='confirm-modal-close'
					onClick={onCancel}
					aria-label='Close'
				>
					<X size={18} />
				</button>
				<h2 id='confirm-modal-title'>{title}</h2>
				<p id='confirm-modal-message'>{message}</p>
				<div className='confirm-modal-actions'>
					<button type='button' className='btn-soft' onClick={onCancel}>
						{cancelLabel}
					</button>
					<button
						type='button'
						className={danger ? 'confirm-modal-danger' : 'btn-primary'}
						onClick={() => void onConfirm()}
					>
						{confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
}