/**
 * Image Editor Supported Action Types and Metadata - Sceneity / Intellstudio
 */

export const EDITOR_ACTIONS = {
    GENERATE: 'generate',
    EDIT: 'edit',
    INPAINT: 'inpaint',
    OUTPAINT: 'outpaint',
    REMOVE_OBJECT: 'remove_object',
    REPLACE_OBJECT: 'replace_object',
    REMOVE_BACKGROUND: 'remove_background',
    CHANGE_BACKGROUND: 'change_background',
    UPSCALE: 'upscale',
    RELIGHT: 'relight',
    RESTYLE: 'restyle',
    EXPAND: 'expand',
    EXTEND: 'extend',
    VARIATION: 'variation',
    REFERENCE_IMAGE: 'reference_image',
    FACE_CONSISTENCY: 'face_consistency'
};

export const ACTION_TASK_MAPPING = {
    generate: 'text-to-image',
    edit: 'image-edit',
    inpaint: 'inpaint',
    outpaint: 'outpaint',
    remove_object: 'inpaint',
    replace_object: 'inpaint',
    remove_background: 'remove-background',
    change_background: 'inpaint',
    upscale: 'upscale',
    relight: 'image-edit',
    restyle: 'image-edit',
    expand: 'outpaint',
    extend: 'outpaint',
    variation: 'image-edit',
    reference_image: 'text-to-image',
    face_consistency: 'image-edit'
};

export default {
    EDITOR_ACTIONS,
    ACTION_TASK_MAPPING
};
