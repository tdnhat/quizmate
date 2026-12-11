import type { SubjectResponse, TopicResponse } from '@/features/curriculum';
import type { SubjectFormValues, TopicFormValues } from '../configurations/subject-form.schema';
import type {
	SaveSubjectRequest,
	SaveTopicRequest,
} from '../models/request/save-curriculum-item.request';

export function toSubjectFormDefaults(subject?: SubjectResponse | null): SubjectFormValues {
	if (!subject) {
		return {
			curriculumId: 0,
			gradeId: 0,
			name: '',
			description: '',
			colorPreset: 'blue',
			icon: '',
			displayOrder: 0,
		};
	}

	return {
		curriculumId: subject.curriculumId,
		gradeId: subject.gradeId,
		name: subject.name,
		description: subject.description ?? '',
		colorPreset: subject.colorPreset || 'blue',
		icon: subject.icon ?? '',
		displayOrder: subject.displayOrder ?? 0,
	};
}

export function toSaveSubjectRequest(values: SubjectFormValues): SaveSubjectRequest {
	return {
		gradeId: values.gradeId,
		name: values.name.trim(),
		description: values.description.trim() || null,
		colorPreset: values.colorPreset || 'blue',
		icon: values.icon.trim() || null,
		displayOrder: Math.max(0, Number(values.displayOrder) || 0),
	};
}

export function toTopicFormDefaults(topic?: TopicResponse | null): TopicFormValues {
	return {
		name: topic?.name ?? '',
		parentTopicId: topic?.parentTopicId ? String(topic.parentTopicId) : 'none',
		description: topic?.description ?? '',
		displayOrder: topic?.displayOrder ?? 0,
	};
}

export function toSaveTopicRequest(subjectId: number, values: TopicFormValues): SaveTopicRequest {
	return {
		subjectId,
		parentTopicId: values.parentTopicId === 'none' ? null : Number(values.parentTopicId),
		name: values.name.trim(),
		description: values.description.trim() || null,
		displayOrder: Math.max(0, Number(values.displayOrder) || 0),
	};
}
