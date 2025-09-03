import os
import logging
import textwrap
import tempfile
from pathlib import Path
from PyPDF2 import PdfReader, PdfWriter
from edsl import FileStore, Scenario, Agent, Survey, QuestionFreeText, AgentList, Model
from edsl.coop import Coop

logger = logging.getLogger(__name__)

class EDSLService:
    def __init__(self, api_key=None):
        """Initialize EDSL service with API key"""
        if api_key:
            os.environ['EXPECTED_PARROT_API_KEY'] = api_key
        
        # Initialize Coop for authentication
        try:
            self.coop = Coop()
            logger.info("EDSL authentication successful")
        except Exception as e:
            logger.error(f"EDSL authentication failed: {str(e)}")
            raise Exception(f"Failed to authenticate with Expected Parrot: {str(e)}")
    
    def limit_pdf_pages(self, pdf_path, max_pages=10):
        """Limit PDF to first N pages to control costs"""
        try:
            reader = PdfReader(pdf_path)
            
            # If PDF has fewer pages than limit, return original
            if len(reader.pages) <= max_pages:
                return pdf_path
            
            # Create limited PDF
            writer = PdfWriter()
            for i in range(min(max_pages, len(reader.pages))):
                writer.add_page(reader.pages[i])
            
            # Save to temporary file
            limited_pdf_path = pdf_path.replace('.pdf', f'_limited_{max_pages}pages.pdf')
            with open(limited_pdf_path, 'wb') as output_file:
                writer.write(output_file)
            
            logger.info(f"Limited PDF from {len(reader.pages)} pages to {max_pages} pages")
            return limited_pdf_path
            
        except Exception as e:
            logger.warning(f"Could not limit PDF pages: {e}, using original file")
            return pdf_path

    def run_complete_review_process(self, paper_path, models=None, referees=None, max_pages=10):
        """
        Run the complete review process as a single EDSL job, matching the notebook approach.
        This generates referee reports, author response, and referee rebuttals in one go.
        """
        try:
            logger.info(f"Starting complete review process for paper: {paper_path}")
            
            # Limit PDF to first N pages to control costs
            limited_paper_path = self.limit_pdf_pages(paper_path, max_pages)
            
            # Create file store for the paper
            paper_file = FileStore(path=limited_paper_path)
            scenario = Scenario({'paper': paper_file})
            
            # Use custom referees if provided, otherwise use defaults
            if referees is None:
                # Default referee agents matching the notebook personas
                a1 = Agent(
                    name="Econometrics Ed",
                    traits={
                        'persona': """You are a PhD economist and assistant professor at a
                        top US Econ Department. You are particularly focused on econometrics and statistical issues in the work you review and do."""
                    }
                )
                a2 = Agent(
                    name="Policy Pam",
                    traits={
                        'persona': """You are a PhD economist and assistant professor at a
                        top US Econ Department. When reviewing, you are primarily focused on big-picture / what's at stake.
                        You always want to know what are the practical and policy implications of the work."""
                    }
                )
                a3 = Agent(
                    name="Literary Lenore",
                    traits={
                        'persona': """You are a PhD economist and assistant professor at a
                        top US Econ Department. When reviewing, while you are an expert economist, you are primarily focused on the clarity and quality of the writing.
                        You are nitpicky about style and grammar errors. You appreciate a well-crafted argument and note areas of the text that lack panache."""
                    }
                )
                referees = AgentList([a1, a2, a3])
            
            # Create the sequential questions that reference each other
            q_review = QuestionFreeText(
                question_text="""Please provide a critical referee report on this paper: {{scenario.paper}}""",
                question_name='full_review'
            )
            
            q_response_to_review = QuestionFreeText(
                question_name='response_to_review',
                question_text=textwrap.dedent("""\
                You submitted this paper: {{ scenario.paper}}.
                You received this review {{ full_review.answer }}.
                Please write a detailed response to the review.
                Push back on critiques that you don't agree with or that you think are wrong and explain why.
                Support your arguments with evidence from the paper.""")
            )
            
            q_round_two = QuestionFreeText(
                question_name='reviewer_round_2',
                question_text=textwrap.dedent("""\
                You reviewed this paper: {{ scenario.paper}}.
                Your review of the paper was: {{ full_review.answer }}.
                The author has now responded with this:
                <author response>
                {{ response_to_review.answer }}.
                </author response>
                Please tell us whether your critiques were adequately addressed, point by point.""")
            )
            
            # Create survey with all three questions
            survey = Survey([q_review, q_response_to_review, q_round_two])
            
            # Use custom models if provided, otherwise use defaults
            if models is None:
                # Default models that support PDFs - matching the notebook
                models = [
                    Model("claude-3-5-sonnet-20241022", service_name="anthropic"),
                    Model("gemini-1.5-pro-002", service_name="google"),
                ]
            
            # Run the complete process
            logger.info("Running EDSL survey with referees and models...")
            results = survey.by(referees).by(models).by(scenario).run()
            
            # Parse and format results
            formatted_results = self._format_results(results)
            
            # Store raw results for Word document generation
            formatted_results['raw_results'] = results
            
            logger.info("Complete review process finished successfully")
            
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error in complete review process: {str(e)}")
            raise Exception(f"Failed to run complete review process: {str(e)}")
    
    def _format_results(self, results):
        """Format the EDSL results into the expected structure"""
        try:
            # Group results by agent (referee)
            referee_results = {}
            
            for result in results:
                agent_name = result.agent.name
                model_name = result.model.model
                
                if agent_name not in referee_results:
                    referee_results[agent_name] = []
                
                referee_results[agent_name].append({
                    'model': model_name,
                    'full_review': result.answer.get('full_review', ''),
                    'response_to_review': result.answer.get('response_to_review', ''),
                    'reviewer_round_2': result.answer.get('reviewer_round_2', '')
                })
            
            # Format as the expected output structure
            referee_reports_list = []
            author_responses_list = []
            referee_rebuttals_list = []
            
            for agent_name, agent_results in referee_results.items():
                for i, result in enumerate(agent_results):
                    model_suffix = f" ({result['model']})" if len(agent_results) > 1 else ""
                    
                    # Referee reports
                    referee_reports_list.append(f"""
=== REFEREE REPORT: {agent_name}{model_suffix} ===

{result['full_review']}

==========================================""")
                    
                    # Author responses (only need one per agent)
                    if i == 0:  # Use first model's response to avoid duplication
                        author_responses_list.append(f"""
=== AUTHOR RESPONSE TO {agent_name} ===

{result['response_to_review']}

=========================================""")
                    
                    # Referee rebuttals
                    referee_rebuttals_list.append(f"""
=== REFEREE REBUTTAL: {agent_name}{model_suffix} ===

{result['reviewer_round_2']}

============================================""")
            
            return {
                'referee_reports': '\n'.join(referee_reports_list),
                'author_response': '\n'.join(author_responses_list),
                'referee_rebuttals': '\n'.join(referee_rebuttals_list)
            }
            
        except Exception as e:
            logger.error(f"Error formatting results: {str(e)}")
            raise Exception(f"Failed to format results: {str(e)}")

    def generate_word_document(self, results, paper_title="Academic Paper Review"):
        """Generate Word document report matching the notebook approach"""
        try:
            # Extract raw EDSL results
            raw_results = results.get('raw_results')
            if not raw_results:
                raise Exception("No raw EDSL results available for Word generation")
            
            logger.info("Generating Word document report")
            
            # Define report template matching the notebook
            report_template = """
# Review by {{ model }} playing role of '{{ agent_name }}'

## Paper Review

{{ full_review }}

## Response to Review

{{ response_to_review }}

## Referee's Response

{{ reviewer_round_2 }}

"""
            
            # Generate unique filename
            output_filename = f"{paper_title.replace(' ', '_')}_review_report.docx"
            output_path = Path(tempfile.gettempdir()) / output_filename
            
            # Use EDSL's built-in report generation
            doc_report = raw_results.report_from_template(
                template=report_template,
                format='docx'
            )
            doc_report.save(str(output_path))
            
            logger.info(f"Word document generated: {output_path}")
            return str(output_path)
            
        except Exception as e:
            logger.error(f"Error generating Word document: {str(e)}")
            raise Exception(f"Failed to generate Word document: {str(e)}")

    # Legacy methods for backward compatibility
    def generate_referee_reports(self, paper_path):
        """Legacy method - now runs complete process and returns only referee reports"""
        complete_results = self.run_complete_review_process(paper_path)
        return complete_results['referee_reports']
    
    def generate_author_response(self, paper_path, referee_reports):
        """Legacy method - now runs complete process and returns only author response"""
        complete_results = self.run_complete_review_process(paper_path)
        return complete_results['author_response']
    
    def generate_referee_rebuttals(self, referee_reports, author_response):
        """Legacy method - now runs complete process and returns only referee rebuttals"""
        # This is problematic since we need the paper path, but keeping for compatibility
        logger.warning("generate_referee_rebuttals called without paper_path - this may not work properly")
        return "Error: This method requires running the complete process from the beginning"