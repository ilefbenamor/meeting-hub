from rest_framework import serializers
from .models import ActionItem, Question, AgentRun


class ActionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActionItem
        fields = ['id', 'meeting', 'description', 'assignee', 'due_date', 'priority', 'status', 'created_at']
        read_only_fields = ['id', 'meeting', 'created_at']


class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ['id', 'meeting', 'text', 'asked_by', 'is_answered', 'created_at']
        read_only_fields = ['id', 'meeting', 'created_at']


class AgentRunSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentRun
        fields = ['id', 'agent_name', 'status', 'execution_time_seconds', 'created_at', 'output_data']
        read_only_fields = ['id', 'created_at']