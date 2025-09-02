import os
import logging
from edsl import FileStore, Scenario, Agent, Survey, QuestionFreeText, AgentList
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
    
    def generate_referee_reports(self, paper_path):
        """Generate simulated referee reports for the uploaded paper"""
        try:
            logger.info(f"Generating referee reports for paper: {paper_path}")
            
            # Create file store for the paper
            paper_file = FileStore(path=paper_path)
            scenario = Scenario({'paper': paper_file})
            
            # Create referee agents with different perspectives
            referees = AgentList([
                Agent(traits={
                    "name": "Dr. Sarah Mitchell",
                    "expertise": "Econometrics and Applied Microeconomics",
                    "institution": "Stanford University",
                    "experience": "15 years in academic research",
                    "reviewing_style": "thorough and constructive, focuses on methodology"
                }),
                Agent(traits={
                    "name": "Prof. James Thompson",
                    "expertise": "Macroeconomics and Policy Analysis",
                    "institution": "MIT",
                    "experience": "20 years in academic research",
                    "reviewing_style": "critical but fair, emphasizes theoretical contribution"
                }),
                Agent(traits={
                    "name": "Dr. Elena Rodriguez",
                    "expertise": "Development Economics and Behavioral Economics",
                    "institution": "UC Berkeley",
                    "experience": "12 years in academic research",
                    "reviewing_style": "detail-oriented, focuses on practical implications"
                })
            ])
            
            # Create referee report questions
            referee_question = QuestionFreeText(
                question_name="referee_report",
                question_text="""
                You are an expert academic referee for a top economics journal. Please provide a comprehensive review of the uploaded paper following standard academic review practices.

                Your review should include:

                1. **Summary**: Brief summary of the paper's main contribution and findings
                2. **Strengths**: What are the paper's main strengths?
                3. **Weaknesses**: What are the significant weaknesses or limitations?
                4. **Methodology**: Assessment of the research methods used
                5. **Literature Review**: How well does the paper engage with existing literature?
                6. **Clarity**: Is the paper well-written and clearly presented?
                7. **Significance**: What is the contribution to the field?
                8. **Recommendation**: Accept, Minor Revisions, Major Revisions, or Reject (with reasoning)
                9. **Specific Comments**: Detailed line-by-line comments and suggestions

                Please be thorough, constructive, and maintain the high standards expected for academic publication.
                
                Paper content: {{ paper }}
                """
            )
            
            # Run the survey
            survey = Survey([referee_question])
            results = survey.by(referees).by(scenario).run()
            
            # Format the results
            reports = []
            for i, result in enumerate(results):
                agent_traits = result.agent.traits
                report = f"""
=== REFEREE REPORT {i+1} ===
Reviewer: {agent_traits.get('name', 'Anonymous')}
Institution: {agent_traits.get('institution', 'Not specified')}
Expertise: {agent_traits.get('expertise', 'Not specified')}

{result.answer['referee_report']}

=====================================
"""
                reports.append(report)
            
            combined_reports = "\n".join(reports)
            logger.info("Referee reports generated successfully")
            return combined_reports
            
        except Exception as e:
            logger.error(f"Error generating referee reports: {str(e)}")
            raise Exception(f"Failed to generate referee reports: {str(e)}")
    
    def generate_author_response(self, paper_path, referee_reports):
        """Generate author response to referee comments"""
        try:
            logger.info("Generating author response to referee reports")
            
            # Create file store for the paper
            paper_file = FileStore(path=paper_path)
            scenario = Scenario({
                'paper': paper_file,
                'referee_reports': referee_reports
            })
            
            # Create author agent
            author = Agent(traits={
                "role": "paper_author",
                "expertise": "Subject matter expert and original researcher",
                "goal": "Address reviewer concerns professionally and improve the paper"
            })
            
            # Create author response question
            response_question = QuestionFreeText(
                question_name="author_response",
                question_text="""
                You are the author of the academic paper who has received referee reports. Please provide a comprehensive response to the referees' comments following standard academic practices.

                Your response should:

                1. **Thank the referees** for their time and constructive feedback
                2. **Address each major point** raised by the referees systematically
                3. **Explain any changes** you would make to address concerns
                4. **Defend your methodology** where appropriate with additional evidence
                5. **Acknowledge limitations** honestly where valid points are raised
                6. **Provide additional analysis** if requested and feasible
                7. **Clarify any misunderstandings** about your work
                8. **Show how suggested improvements** would strengthen the paper

                Please be professional, respectful, and thorough in addressing all substantive comments.

                Original paper: {{ paper }}
                
                Referee reports to address: {{ referee_reports }}
                """
            )
            
            # Run the survey
            survey = Survey([response_question])
            results = survey.by(author).by(scenario).run()
            
            # Get the response
            author_response = results[0].answer['author_response']
            
            formatted_response = f"""
=== AUTHOR RESPONSE TO REFEREE REPORTS ===

{author_response}

==========================================
"""
            
            logger.info("Author response generated successfully")
            return formatted_response
            
        except Exception as e:
            logger.error(f"Error generating author response: {str(e)}")
            raise Exception(f"Failed to generate author response: {str(e)}")
    
    def generate_referee_rebuttals(self, referee_reports, author_response):
        """Generate referee rebuttals to author response"""
        try:
            logger.info("Generating referee rebuttals to author response")
            
            scenario = Scenario({
                'original_reports': referee_reports,
                'author_response': author_response
            })
            
            # Create referee agents for rebuttals
            referees = AgentList([
                Agent(traits={
                    "name": "Dr. Sarah Mitchell",
                    "role": "academic_referee",
                    "reviewing_round": "second_round",
                    "focus": "evaluate author's responses and determine if concerns were adequately addressed"
                }),
                Agent(traits={
                    "name": "Prof. James Thompson", 
                    "role": "academic_referee",
                    "reviewing_round": "second_round",
                    "focus": "assess quality of revisions and remaining issues"
                }),
                Agent(traits={
                    "name": "Dr. Elena Rodriguez",
                    "role": "academic_referee", 
                    "reviewing_round": "second_round",
                    "focus": "determine if the paper meets publication standards after revisions"
                })
            ])
            
            # Create rebuttal question
            rebuttal_question = QuestionFreeText(
                question_name="referee_rebuttal",
                question_text="""
                You are the original referee who provided a review of this academic paper. The author has now responded to your comments and those of other referees. Please provide a rebuttal that evaluates the author's response.

                Your rebuttal should assess:

                1. **Adequacy of responses**: Were your concerns properly addressed?
                2. **Quality of proposed changes**: Do the suggested revisions adequately improve the paper?
                3. **Remaining issues**: What concerns, if any, still need to be addressed?
                4. **New concerns**: Any new issues that arose from the author's response?
                5. **Final recommendation**: Based on the author's response, what is your updated recommendation?

                Be fair but maintain rigorous academic standards. Acknowledge when authors have adequately addressed concerns, but don't hesitate to point out remaining deficiencies.

                Original referee reports: {{ original_reports }}
                
                Author's response: {{ author_response }}
                """
            )
            
            # Run the survey
            survey = Survey([rebuttal_question])
            results = survey.by(referees).by(scenario).run()
            
            # Format the results
            rebuttals = []
            for i, result in enumerate(results):
                rebuttal = f"""
=== REFEREE REBUTTAL {i+1} ===

{result.answer['referee_rebuttal']}

============================
"""
                rebuttals.append(rebuttal)
            
            combined_rebuttals = "\n".join(rebuttals)
            logger.info("Referee rebuttals generated successfully")
            return combined_rebuttals
            
        except Exception as e:
            logger.error(f"Error generating referee rebuttals: {str(e)}")
            raise Exception(f"Failed to generate referee rebuttals: {str(e)}")
